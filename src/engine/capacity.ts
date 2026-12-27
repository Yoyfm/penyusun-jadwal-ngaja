import type {
  CapacityIssue,
  CapacityReport,
  ClassCapacityStat,
  DayKey,
  ScheduleProject,
  Teacher,
  TeacherCapacityStat,
} from '../types/schedule';
import {
  getCandidateBlockWindows,
  getLessonSlotRows,
  isSlotTeachableForClass,
} from './timeUtils';

export function isTeacherAvailableAt(
  teacher: Teacher,
  day: DayKey,
  slotId: string
): boolean {
  if (teacher.availability.blockedDays.includes(day)) return false;
  const blockedInDay = teacher.availability.blockedSlots[day];
  if (blockedInDay && blockedInDay.includes(slotId)) return false;
  return true;
}

/**
 * Analyzes 2-way scheduling capacity:
 * 1. Teacher load vs available slots (accounting for teacher days/slots off AND classes they teach)
 * 2. Class load vs active teaching slots (accounting for tiered dismissal & fixed slots)
 * 3. Block feasibility (checks if a subject's blockSize can actually fit in available contiguous windows)
 */
export function analyzeCapacity(project: ScheduleProject): CapacityReport {
  const { timeConfig, classes, teachers, subjects, assignments, schedule } = project;
  const lessonRows = getLessonSlotRows(timeConfig);
  const activeDays = timeConfig.activeDays;

  const issues: CapacityIssue[] = [];
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const classMap = new Map(classes.map((c) => [c.id, c]));

  // Count scheduled JP per teacher and per class
  const scheduledByTeacher = new Map<string, number>();
  const scheduledByClass = new Map<string, number>();

  for (const entry of Object.values(schedule)) {
    scheduledByTeacher.set(entry.teacherId, (scheduledByTeacher.get(entry.teacherId) ?? 0) + 1);
    scheduledByClass.set(entry.classId, (scheduledByClass.get(entry.classId) ?? 0) + 1);
  }

  // 1. Class capacity analysis
  const classStats: ClassCapacityStat[] = classes.map((cls) => {
    let availableSlots = 0;
    for (const day of activeDays) {
      for (const row of lessonRows) {
        if (isSlotTeachableForClass(timeConfig, cls.id, day, row)) {
          availableSlots++;
        }
      }
    }

    const assignedJp = assignments
      .filter((a) => a.classId === cls.id)
      .reduce((sum, a) => sum + a.jpPerWeek, 0);

    const scheduledJp = scheduledByClass.get(cls.id) ?? 0;
    const isOverloaded = assignedJp > availableSlots;

    if (isOverloaded) {
      issues.push({
        id: `cap-class-${cls.id}`,
        severity: 'error',
        scope: 'class',
        targetId: cls.id,
        targetName: cls.name,
        requiredJp: assignedJp,
        availableSlots,
        message: `${cls.name}: Total beban mapel (${assignedJp} JP) melebihi slot aktif tersedia (${availableSlots} slot). Kurangi JP mapel atau tambah jam pulang kelas ini.`,
      });
    }

    return {
      classId: cls.id,
      className: cls.name,
      assignedJp,
      scheduledJp,
      availableSlots,
      isOverloaded,
    };
  });

  // 2. Teacher capacity analysis
  const teacherStats: TeacherCapacityStat[] = teachers.map((teacher) => {
    const teacherAssignments = assignments.filter((a) => a.teacherId === teacher.id);
    const assignedJp = teacherAssignments.reduce((sum, a) => sum + a.jpPerWeek, 0);
    const taughtClassIds = Array.from(new Set(teacherAssignments.map((a) => a.classId)));

    // If teacher has assigned classes, count slots where teacher is available AND at least one of their classes is active.
    // If teacher has no assignments yet, count general available slots across active classes (or all lesson slots).
    const relevantClassIds =
      taughtClassIds.length > 0 ? taughtClassIds : classes.map((c) => c.id);

    let availableSlots = 0;
    for (const day of activeDays) {
      if (teacher.availability.blockedDays.includes(day)) continue;
      for (const row of lessonRows) {
        if (!isTeacherAvailableAt(teacher, day, row.id)) continue;
        if (relevantClassIds.length === 0) {
          availableSlots++;
        } else {
          const anyClassOpen = relevantClassIds.some((cid) =>
            isSlotTeachableForClass(timeConfig, cid, day, row)
          );
          if (anyClassOpen) availableSlots++;
        }
      }
    }

    const scheduledJp = scheduledByTeacher.get(teacher.id) ?? 0;
    const isOverloaded = assignedJp > availableSlots;

    if (isOverloaded) {
      issues.push({
        id: `cap-teacher-${teacher.id}`,
        severity: 'error',
        scope: 'teacher',
        targetId: teacher.id,
        targetName: teacher.name,
        requiredJp: assignedJp,
        availableSlots,
        message: `Guru ${teacher.name} (${teacher.initials}): Total beban ${assignedJp} JP melebihi slot tersedia (${availableSlots} slot aktif). Kurangi hari/jam libur atau bagi beban ke guru lain.`,
      });
    } else if (assignedJp > 0 && availableSlots > 0 && assignedJp / availableSlots >= 0.92 && teacher.role === 'specialist') {
      issues.push({
        id: `cap-teacher-tight-${teacher.id}`,
        severity: 'warning',
        scope: 'teacher',
        targetId: teacher.id,
        targetName: teacher.name,
        requiredJp: assignedJp,
        availableSlots,
        message: `Guru ${teacher.name} (${teacher.initials}) memiliki jadwal sangat padat (${assignedJp}/${availableSlots} slot terpakai).`,
      });
    }

    return {
      teacherId: teacher.id,
      teacherName: teacher.name,
      role: teacher.role,
      assignedJp,
      scheduledJp,
      availableSlots,
      isOverloaded,
      blockedDaysCount: teacher.availability.blockedDays.filter((d) => activeDays.includes(d)).length,
    };
  });

  // 3. Block feasibility check per assignment & per teacher for large blocks (blockSize >= 2)
  for (const asg of assignments) {
    if (asg.jpPerWeek <= 0 || asg.blockSize <= 1) continue;
    const teacher = teacherMap.get(asg.teacherId);
    const cls = classMap.get(asg.classId);
    const subj = subjectMap.get(asg.subjectId);
    if (!teacher || !cls || !subj) continue;

    const effectiveBlock = Math.min(asg.blockSize, asg.jpPerWeek);
    let validWindowCount = 0;

    for (const day of activeDays) {
      if (teacher.availability.blockedDays.includes(day)) continue;
      const windows = getCandidateBlockWindows(timeConfig, cls.id, day, effectiveBlock);
      for (const win of windows) {
        if (win.every((slotId) => isTeacherAvailableAt(teacher, day, slotId))) {
          validWindowCount++;
        }
      }
    }

    if (validWindowCount === 0) {
      issues.push({
        id: `cap-block-${asg.id}`,
        severity: 'error',
        scope: 'block',
        targetId: asg.id,
        targetName: `${subj.code} - ${cls.name}`,
        requiredJp: effectiveBlock,
        availableSlots: 0,
        message: `Blok ${effectiveBlock} JP untuk ${subj.name} di ${cls.name} (Guru ${teacher.initials}) tidak muat di segmen jam manapun. Perkecil ukuran blok, ubah jadwal libur guru, atau aktifkan "Izinkan blok melewati istirahat".`,
      });
    }
  }

  return {
    hasErrors: issues.some((i) => i.severity === 'error'),
    issues,
    teacherStats,
    classStats,
  };
}
