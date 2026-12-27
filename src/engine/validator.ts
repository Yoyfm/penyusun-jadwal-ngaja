import type {
  CellConflict,
  DayKey,
  ScheduleEntry,
  ScheduleGrid,
  ScheduleProject,
  SmartSuggestion,
  TeachingAssignment,
} from '../types/schedule';
import { isTeacherAvailableAt } from './capacity';
import {
  getCandidateBlockWindows,
  getFixedOverride,
  getSortedSlotRows,
  isClassDismissed,
  makeCellKey,
  parseCellKey,
} from './timeUtils';

export interface PlacementValidationResult {
  valid: boolean;
  reason?: string;
  conflictType?: CellConflict['type'];
  conflictingClassName?: string;
}

export function getAssignmentPlacedCount(
  schedule: ScheduleGrid,
  assignmentId: string
): number {
  let count = 0;
  for (const entry of Object.values(schedule)) {
    if (entry.assignmentId === assignmentId) count++;
  }
  return count;
}

export function getAssignmentPlacedOnDayCount(
  schedule: ScheduleGrid,
  classId: string,
  day: DayKey,
  assignmentId: string
): number {
  let count = 0;
  const prefix = `${classId}__${day}__`;
  for (const [key, entry] of Object.entries(schedule)) {
    if (key.startsWith(prefix) && entry.assignmentId === assignmentId) {
      count++;
    }
  }
  return count;
}

/**
 * Checks if a teacher is already teaching in another class at (day, slotId).
 */
export function findTeacherConflictAtSlot(
  schedule: ScheduleGrid,
  teacherId: string,
  day: DayKey,
  slotId: string,
  ignoreClassId?: string
): { classId: string; entry: ScheduleEntry } | null {
  const suffix = `__${day}__${slotId}`;
  for (const [key, entry] of Object.entries(schedule)) {
    if (!key.endsWith(suffix)) continue;
    if (entry.teacherId !== teacherId) continue;
    if (ignoreClassId && entry.classId === ignoreClassId) continue;
    return { classId: entry.classId, entry };
  }
  return null;
}

/**
 * Validates placing a single cell (assignment) at (classId, day, slotId).
 */
export function validatePlacement(
  project: ScheduleProject,
  schedule: ScheduleGrid,
  assignment: TeachingAssignment,
  day: DayKey,
  slotId: string,
  options?: { ignoreRemainingCheck?: boolean; ignoreCellKey?: string }
): PlacementValidationResult {
  const { timeConfig, classes, teachers } = project;
  const slotRow = timeConfig.slotRows.find((r) => r.id === slotId);
  if (!slotRow || slotRow.kind !== 'lesson') {
    return {
      valid: false,
      conflictType: 'fixed_slot',
      reason: 'Slot ini adalah waktu istirahat/non-pelajaran.',
    };
  }

  if (isClassDismissed(timeConfig, assignment.classId, day, slotId)) {
    return {
      valid: false,
      conflictType: 'class_dismissed',
      reason: 'Kelas ini sudah pulang pada jam tersebut.',
    };
  }

  const fixed = getFixedOverride(timeConfig, assignment.classId, day, slotId);
  if (fixed) {
    return {
      valid: false,
      conflictType: 'fixed_slot',
      reason: `Slot terkunci untuk kegiatan tetap: ${fixed.label}.`,
    };
  }

  const teacher = teachers.find((t) => t.id === assignment.teacherId);
  if (!teacher) {
    return {
      valid: false,
      conflictType: 'missing_assignment',
      reason: 'Data guru tidak ditemukan.',
    };
  }

  if (teacher.availability.blockedDays.includes(day)) {
    return {
      valid: false,
      conflictType: 'teacher_day_off',
      reason: `${teacher.name} libur/tidak mengajar di hari ${day.toUpperCase()}.`,
    };
  }

  if (!isTeacherAvailableAt(teacher, day, slotId)) {
    return {
      valid: false,
      conflictType: 'teacher_slot_off',
      reason: `${teacher.name} tidak tersedia pada jam ini.`,
    };
  }

  // Check teacher double-booking in another class
  const suffix = `__${day}__${slotId}`;
  for (const [key, entry] of Object.entries(schedule)) {
    if (options?.ignoreCellKey && key === options.ignoreCellKey) continue;
    if (!key.endsWith(suffix)) continue;
    if (entry.classId === assignment.classId) continue;
    if (entry.teacherId === assignment.teacherId) {
      const otherClass = classes.find((c) => c.id === entry.classId);
      return {
        valid: false,
        conflictType: 'teacher_double_booked',
        conflictingClassName: otherClass?.name ?? entry.classId,
        reason: `BENTROK! ${teacher.name} sudah mengajar di ${otherClass?.name ?? entry.classId} pada hari & jam yang sama.`,
      };
    }
  }

  if (!options?.ignoreRemainingCheck) {
    const placed = getAssignmentPlacedCount(schedule, assignment.id);
    const existingHere = schedule[makeCellKey(assignment.classId, day, slotId)];
    const replacingSame = existingHere?.assignmentId === assignment.id;
    if (!replacingSame && placed >= assignment.jpPerWeek) {
      return {
        valid: false,
        reason: `Jatah JP (${assignment.jpPerWeek} JP) sudah terpenuhi sepenuhnya.`,
      };
    }
  }

  return { valid: true };
}

/**
 * Validates moving or swapping two cells within the same class (drag-and-drop or click-swap).
 */
export function validateMoveOrSwap(
  project: ScheduleProject,
  schedule: ScheduleGrid,
  sourceKey: string,
  targetKey: string
): { valid: boolean; reason?: string } {
  if (sourceKey === targetKey) return { valid: true };

  const src = parseCellKey(sourceKey);
  const dst = parseCellKey(targetKey);
  if (!src || !dst) return { valid: false, reason: 'Koordinat sel tidak valid.' };

  if (src.classId !== dst.classId) {
    return {
      valid: false,
      reason: 'Pemindahan/penukaran hanya dapat dilakukan di dalam kelas yang sama.',
    };
  }

  const srcEntry = schedule[sourceKey];
  const dstEntry = schedule[targetKey];

  if (!srcEntry) {
    return { valid: false, reason: 'Sel asal kosong.' };
  }
  if (srcEntry.locked || dstEntry?.locked) {
    return { valid: false, reason: 'Sel terkunci (Lock) tidak dapat dipindahkan atau ditukar.' };
  }

  const srcAsg = project.assignments.find((a) => a.id === srcEntry.assignmentId);
  if (!srcAsg) return { valid: false, reason: 'Data penugasan asal tidak ditemukan.' };

  // Build temporary schedule with source & target swapped to check anti-bentrok accurately
  const tempSchedule: ScheduleGrid = { ...schedule };
  delete tempSchedule[sourceKey];
  delete tempSchedule[targetKey];

  const checkSrcToDst = validatePlacement(project, tempSchedule, srcAsg, dst.day, dst.slotId, {
    ignoreRemainingCheck: true,
  });
  if (!checkSrcToDst.valid) {
    return { valid: false, reason: checkSrcToDst.reason };
  }

  if (dstEntry) {
    const dstAsg = project.assignments.find((a) => a.id === dstEntry.assignmentId);
    if (!dstAsg) return { valid: false, reason: 'Data penugasan tujuan tidak ditemukan.' };
    tempSchedule[targetKey] = { ...srcEntry };

    const checkDstToSrc = validatePlacement(project, tempSchedule, dstAsg, src.day, src.slotId, {
      ignoreRemainingCheck: true,
    });
    if (!checkDstToSrc.valid) {
      return { valid: false, reason: `Gagal tukar: ${checkDstToSrc.reason}` };
    }
  }

  return { valid: true };
}

/**
 * Returns Smart Suggestions for an empty cell (classId, day, slotId):
 * ONLY assignments belonging to `classId` where:
 *  - remaining JP > 0
 *  - teacher is free at (day, slotId) & not blocked
 *  - cell itself is active/teachable
 */
export function getSmartSuggestions(
  project: ScheduleProject,
  classId: string,
  day: DayKey,
  slotId: string
): SmartSuggestion[] {
  const { assignments, subjects, teachers, schedule, timeConfig } = project;
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));

  const classAssignments = assignments.filter((a) => a.classId === classId && a.jpPerWeek > 0);
  const suggestions: SmartSuggestion[] = [];

  for (const asg of classAssignments) {
    const placed = getAssignmentPlacedCount(schedule, asg.id);
    const remainingJp = asg.jpPerWeek - placed;
    if (remainingJp <= 0) continue;

    const check = validatePlacement(project, schedule, asg, day, slotId);
    if (!check.valid) continue;

    const subject = subjectMap.get(asg.subjectId);
    const teacher = teacherMap.get(asg.teacherId);
    if (!subject || !teacher) continue;

    const placedTodayCount = getAssignmentPlacedOnDayCount(schedule, classId, day, asg.id);

    // Check if full block (min(blockSize, remainingJp)) can start at or include this slotId
    const desiredBlock = Math.min(Math.max(1, asg.blockSize), remainingJp);
    let recommendedBlockSlotIds: string[] = [slotId];
    let canFitFullBlock = desiredBlock === 1;

    if (desiredBlock > 1) {
      const windows = getCandidateBlockWindows(timeConfig, classId, day, desiredBlock);
      // Prefer a window starting at slotId, else any window containing slotId
      const orderedWindows = [
        ...windows.filter((w) => w[0] === slotId),
        ...windows.filter((w) => w[0] !== slotId && w.includes(slotId)),
      ];

      for (const win of orderedWindows) {
        const allOk = win.every((sid) => {
          const k = makeCellKey(classId, day, sid);
          if (schedule[k]) return false;
          const res = validatePlacement(project, schedule, asg, day, sid, {
            ignoreRemainingCheck: true,
          });
          return res.valid;
        });
        if (allOk) {
          canFitFullBlock = true;
          recommendedBlockSlotIds = win;
          break;
        }
      }
    }

    let warningNote: string | undefined;
    if (placedTodayCount >= asg.maxPerDay) {
      warningNote = `Sudah ${placedTodayCount} JP hari ini (batas ${asg.maxPerDay} JP/hari)`;
    } else if (desiredBlock > 1 && !canFitFullBlock) {
      warningNote = `Blok ${desiredBlock} JP tidak cukup berturut-turut di jam ini (tetap bisa diisi 1 JP)`;
    }

    suggestions.push({
      assignment: asg,
      subject,
      teacher,
      remainingJp,
      placedTodayCount,
      canFitFullBlock,
      recommendedBlockSlotIds,
      warningNote,
    });
  }

  // Sort: Specialist first, then full-block-fit first, then higher remaining JP
  suggestions.sort((a, b) => {
    if (a.teacher.role !== b.teacher.role) {
      return a.teacher.role === 'specialist' ? -1 : 1;
    }
    if (a.canFitFullBlock !== b.canFitFullBlock) {
      return a.canFitFullBlock ? -1 : 1;
    }
    return b.remainingJp - a.remainingJp;
  });

  return suggestions;
}

/**
 * Scans the entire timetable for any hard-constraint violations
 * (useful when user edits teacher days off or dismissal times after placing entries).
 */
export function detectAllConflicts(project: ScheduleProject): CellConflict[] {
  const { schedule, timeConfig, teachers, classes } = project;
  const conflicts: CellConflict[] = [];
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const slotRowMap = new Map(getSortedSlotRows(timeConfig).map((r) => [r.id, r]));

  // Track teacher occupancy per (day, slotId) -> cellKeys
  const occupancy = new Map<string, { cellKey: string; classId: string; teacherId: string }[]>();

  for (const [cellKey, entry] of Object.entries(schedule)) {
    const parsed = parseCellKey(cellKey);
    if (!parsed) continue;
    const { classId, day, slotId } = parsed;

    const teacher = teacherMap.get(entry.teacherId);
    const row = slotRowMap.get(slotId);

    if (!row || row.kind !== 'lesson') {
      conflicts.push({
        cellKey,
        classId,
        day,
        slotId,
        type: 'fixed_slot',
        message: 'Terisi di slot istirahat/non-pelajaran.',
      });
    } else if (isClassDismissed(timeConfig, classId, day, slotId)) {
      conflicts.push({
        cellKey,
        classId,
        day,
        slotId,
        type: 'class_dismissed',
        message: 'Kelas sudah pulang pada jam ini.',
      });
    } else {
      const fixed = getFixedOverride(timeConfig, classId, day, slotId);
      if (fixed) {
        conflicts.push({
          cellKey,
          classId,
          day,
          slotId,
          type: 'fixed_slot',
          message: `Bertabrakan dengan kegiatan tetap: ${fixed.label}.`,
        });
      }
    }

    if (teacher) {
      if (teacher.availability.blockedDays.includes(day)) {
        conflicts.push({
          cellKey,
          classId,
          day,
          slotId,
          type: 'teacher_day_off',
          message: `${teacher.name} libur hari ${day.toUpperCase()}.`,
        });
      } else if (!isTeacherAvailableAt(teacher, day, slotId)) {
        conflicts.push({
          cellKey,
          classId,
          day,
          slotId,
          type: 'teacher_slot_off',
          message: `${teacher.name} tidak tersedia di jam ini.`,
        });
      }
    }

    const occKey = `${entry.teacherId}__${day}__${slotId}`;
    const list = occupancy.get(occKey) ?? [];
    list.push({ cellKey, classId, teacherId: entry.teacherId });
    occupancy.set(occKey, list);
  }

  for (const entries of occupancy.values()) {
    if (entries.length <= 1) continue;
    for (const item of entries) {
      const parsed = parseCellKey(item.cellKey);
      if (!parsed) continue;
      const teacher = teacherMap.get(item.teacherId);
      const others = entries
        .filter((e) => e.classId !== item.classId)
        .map((e) => classMap.get(e.classId)?.name ?? e.classId);

      conflicts.push({
        cellKey: item.cellKey,
        classId: parsed.classId,
        day: parsed.day,
        slotId: parsed.slotId,
        type: 'teacher_double_booked',
        relatedClassIds: entries.filter((e) => e.classId !== item.classId).map((e) => e.classId),
        message: `Bentrok! ${teacher?.name ?? 'Guru'} juga mengajar di ${others.join(', ')} pada jam yang sama.`,
      });
    }
  }

  return conflicts;
}
