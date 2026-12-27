import type {
  AutoGenerateResult,
  DayKey,
  ScheduleGrid,
  ScheduleProject,
  Teacher,
  TeachingAssignment,
  UnplacedTaskDiagnostic,
} from '../types/schedule';
import { isTeacherAvailableAt } from './capacity';
import {
  getCandidateBlockWindows,
  makeCellKey,
  parseCellKey,
} from './timeUtils';

interface ChunkTask {
  id: string;
  assignment: TeachingAssignment;
  size: number; // number of consecutive slots in this chunk
  teacher: Teacher;
  className: string;
  subjectName: string;
}

interface CandidatePlacement {
  day: DayKey;
  slotIds: string[];
  score: number;
}

function splitIntoChunks(remainingJp: number, blockSize: number, maxPerDay: number): number[] {
  const chunks: number[] = [];
  let rem = remainingJp;
  const effBlock = Math.max(1, Math.min(blockSize, maxPerDay || blockSize));

  while (rem > 0) {
    if (rem >= effBlock) {
      chunks.push(effBlock);
      rem -= effBlock;
    } else {
      chunks.push(rem);
      rem = 0;
    }
  }
  return chunks;
}

function buildOccupancySets(schedule: ScheduleGrid) {
  const teacherBusy = new Set<string>(); // `${teacherId}__${day}__${slotId}`
  const classBusy = new Set<string>(); // `${classId}__${day}__${slotId}`
  const assignmentDayCount = new Map<string, number>(); // `${assignmentId}__${day}` -> count
  const assignmentTotalCount = new Map<string, number>(); // assignmentId -> count

  for (const [key, entry] of Object.entries(schedule)) {
    const parsed = parseCellKey(key);
    if (!parsed) continue;
    const { classId, day, slotId } = parsed;
    teacherBusy.add(`${entry.teacherId}__${day}__${slotId}`);
    classBusy.add(`${classId}__${day}__${slotId}`);
    const adKey = `${entry.assignmentId}__${day}`;
    assignmentDayCount.set(adKey, (assignmentDayCount.get(adKey) ?? 0) + 1);
    assignmentTotalCount.set(entry.assignmentId, (assignmentTotalCount.get(entry.assignmentId) ?? 0) + 1);
  }

  return { teacherBusy, classBusy, assignmentDayCount, assignmentTotalCount };
}

/**
 * Computes valid candidate placements for a single chunk task given current occupancy state.
 */
function getValidPlacementsForTask(
  project: ScheduleProject,
  task: ChunkTask,
  teacherBusy: Set<string>,
  classBusy: Set<string>,
  assignmentDayCount: Map<string, number>,
  classDayLoad: Map<string, number>,
  teacherDayLoad: Map<string, number>,
  randomizeNoise: boolean
): CandidatePlacement[] {
  const { timeConfig } = project;
  const { assignment, size, teacher } = task;
  const candidates: CandidatePlacement[] = [];

  for (const day of timeConfig.activeDays) {
    if (teacher.availability.blockedDays.includes(day)) continue;

    const placedToday = assignmentDayCount.get(`${assignment.id}__${day}`) ?? 0;
    if (placedToday + size > Math.max(assignment.maxPerDay, size)) continue;

    const windows = getCandidateBlockWindows(timeConfig, assignment.classId, day, size);
    for (const win of windows) {
      let ok = true;
      for (const slotId of win) {
        if (!isTeacherAvailableAt(teacher, day, slotId)) {
          ok = false;
          break;
        }
        if (classBusy.has(`${assignment.classId}__${day}__${slotId}`)) {
          ok = false;
          break;
        }
        if (teacherBusy.has(`${teacher.id}__${day}__${slotId}`)) {
          ok = false;
          break;
        }
      }

      if (!ok) continue;

      // Score placement for quality & balance (lower score = preferred)
      // 1. Strongly avoid placing same subject twice on the same day
      // 2. Prefer spreading teacher load & class load across days
      // 3. For 3-JP blocks like PJOK, prefer morning slots slightly
      const sameDayPenalty = placedToday > 0 ? 50 : 0;
      const tLoad = teacherDayLoad.get(`${teacher.id}__${day}`) ?? 0;
      const cLoad = classDayLoad.get(`${assignment.classId}__${day}`) ?? 0;
      const noise = randomizeNoise ? Math.random() * 1.5 : 0;

      candidates.push({
        day,
        slotIds: win,
        score: sameDayPenalty + tLoad * 1.4 + cLoad * 0.8 + noise,
      });
    }
  }

  candidates.sort((a, b) => a.score - b.score);
  return candidates;
}

function diagnoseUnplacedTask(
  project: ScheduleProject,
  task: ChunkTask,
  teacherBusy: Set<string>,
  classBusy: Set<string>
): string {
  const { timeConfig } = project;
  const { assignment, size, teacher } = task;

  let anyWindowInClass = 0;
  let anyWindowTeacherAvail = 0;
  let teacherConflictBlocks = 0;
  let classBusyBlocks = 0;

  for (const day of timeConfig.activeDays) {
    const windows = getCandidateBlockWindows(timeConfig, assignment.classId, day, size);
    anyWindowInClass += windows.length;
    if (teacher.availability.blockedDays.includes(day)) continue;

    for (const win of windows) {
      if (!win.every((sid) => isTeacherAvailableAt(teacher, day, sid))) continue;
      anyWindowTeacherAvail++;
      const cBlocked = win.some((sid) => classBusy.has(`${assignment.classId}__${day}__${sid}`));
      const tBlocked = win.some((sid) => teacherBusy.has(`${teacher.id}__${day}__${sid}`));
      if (cBlocked) classBusyBlocks++;
      if (tBlocked) teacherConflictBlocks++;
    }
  }

  if (anyWindowInClass === 0) {
    return `Tidak ada segmen ${size} JP berturut-turut di ${task.className} (cek jam pulang atau aktifkan opsi blok melewati istirahat).`;
  }
  if (anyWindowTeacherAvail === 0) {
    return `Jadwal libur/tidak tersedia ${teacher.name} tidak menyisakan segmen ${size} JP berturut-turut untuk ${task.className}.`;
  }
  if (teacherConflictBlocks >= anyWindowTeacherAvail) {
    return `Semua slot kosong ${teacher.name} sudah penuh dipakai kelas lain. Coba buka hari/jam libur atau kurangi ukuran blok.`;
  }
  if (classBusyBlocks >= anyWindowTeacherAvail) {
    return `Slot ${task.className} di hari aktif ${teacher.name} sudah terisi jadwal lain (cek slot terkunci).`;
  }
  return `Kombinasi konstrain blok ${size} JP dan hari libur ${teacher.name} terlalu padat untuk penempatan otomatis penuh.`;
}

/**
 * LAYER 1: Auto-Generate Guru Mapel Keliling (role === 'specialist')
 * Uses MRV (Most Constrained Variable first) + bounded Backtracking + Best-Partial preservation.
 * Always preserves ALL locked entries and clears only unlocked specialist entries before solving.
 */
export function generateSpecialistLayer(
  project: ScheduleProject,
  options?: { randomize?: boolean; maxNodes?: number; maxMs?: number }
): AutoGenerateResult {
  const startMs = performance.now();
  const maxNodes = options?.maxNodes ?? 45000;
  const maxMs = options?.maxMs ?? 1500;
  const randomize = options?.randomize ?? false;

  const teacherMap = new Map(project.teachers.map((t) => [t.id, t]));
  const classMap = new Map(project.classes.map((c) => [c.id, c]));
  const subjectMap = new Map(project.subjects.map((s) => [s.id, s]));

  // Start with existing schedule minus unlocked specialist cells
  const baseSchedule: ScheduleGrid = {};
  for (const [key, entry] of Object.entries(project.schedule)) {
    const teacher = teacherMap.get(entry.teacherId);
    if (entry.locked || teacher?.role !== 'specialist') {
      baseSchedule[key] = { ...entry };
    }
  }

  const { teacherBusy, classBusy, assignmentDayCount, assignmentTotalCount } =
    buildOccupancySets(baseSchedule);

  // Track day loads for balanced scoring
  const classDayLoad = new Map<string, number>();
  const teacherDayLoad = new Map<string, number>();
  for (const [key, entry] of Object.entries(baseSchedule)) {
    const p = parseCellKey(key);
    if (!p) continue;
    classDayLoad.set(`${p.classId}__${p.day}`, (classDayLoad.get(`${p.classId}__${p.day}`) ?? 0) + 1);
    teacherDayLoad.set(`${entry.teacherId}__${p.day}`, (teacherDayLoad.get(`${entry.teacherId}__${p.day}`) ?? 0) + 1);
  }

  // Build chunk tasks for all specialist assignments
  const tasks: ChunkTask[] = [];
  let totalRequestedCount = 0;

  for (const asg of project.assignments) {
    const teacher = teacherMap.get(asg.teacherId);
    if (!teacher || teacher.role !== 'specialist') continue;

    const alreadyPlaced = assignmentTotalCount.get(asg.id) ?? 0;
    const remaining = Math.max(0, asg.jpPerWeek - alreadyPlaced);
    totalRequestedCount += remaining;
    if (remaining <= 0) continue;

    const cls = classMap.get(asg.classId);
    const subj = subjectMap.get(asg.subjectId);
    const chunks = splitIntoChunks(remaining, asg.blockSize, asg.maxPerDay);

    chunks.forEach((size, idx) => {
      tasks.push({
        id: `${asg.id}#${idx}`,
        assignment: asg,
        size,
        teacher,
        className: cls?.name ?? asg.classId,
        subjectName: subj?.name ?? asg.subjectId,
      });
    });
  }

  if (tasks.length === 0) {
    return {
      schedule: baseSchedule,
      placedCount: 0,
      totalRequestedCount: 0,
      unplaced: [],
      elapsedMs: Math.round(performance.now() - startMs),
      layer: 'specialist',
    };
  }

  // Backtracking state
  const currentSchedule: ScheduleGrid = { ...baseSchedule };
  let bestSchedule: ScheduleGrid = { ...baseSchedule };
  let bestPlacedJp = 0;
  let bestUnplacedIndices: number[] = tasks.map((_, i) => i);
  let solvedFully = false;
  let nodesVisited = 0;

  const placedTaskFlags = new Array<boolean>(tasks.length).fill(false);

  const applyPlacement = (task: ChunkTask, cand: CandidatePlacement, groupId: string) => {
    for (const slotId of cand.slotIds) {
      const k = makeCellKey(task.assignment.classId, cand.day, slotId);
      currentSchedule[k] = {
        assignmentId: task.assignment.id,
        classId: task.assignment.classId,
        subjectId: task.assignment.subjectId,
        teacherId: task.assignment.teacherId,
        locked: false,
        blockGroupId: task.size > 1 ? groupId : undefined,
      };
      teacherBusy.add(`${task.teacher.id}__${cand.day}__${slotId}`);
      classBusy.add(`${task.assignment.classId}__${cand.day}__${slotId}`);
    }
    const adKey = `${task.assignment.id}__${cand.day}`;
    assignmentDayCount.set(adKey, (assignmentDayCount.get(adKey) ?? 0) + task.size);
    classDayLoad.set(
      `${task.assignment.classId}__${cand.day}`,
      (classDayLoad.get(`${task.assignment.classId}__${cand.day}`) ?? 0) + task.size
    );
    teacherDayLoad.set(
      `${task.teacher.id}__${cand.day}`,
      (teacherDayLoad.get(`${task.teacher.id}__${cand.day}`) ?? 0) + task.size
    );
  };

  const revertPlacement = (task: ChunkTask, cand: CandidatePlacement) => {
    for (const slotId of cand.slotIds) {
      const k = makeCellKey(task.assignment.classId, cand.day, slotId);
      delete currentSchedule[k];
      teacherBusy.delete(`${task.teacher.id}__${cand.day}__${slotId}`);
      classBusy.delete(`${task.assignment.classId}__${cand.day}__${slotId}`);
    }
    const adKey = `${task.assignment.id}__${cand.day}`;
    assignmentDayCount.set(adKey, Math.max(0, (assignmentDayCount.get(adKey) ?? 0) - task.size));
    classDayLoad.set(
      `${task.assignment.classId}__${cand.day}`,
      Math.max(0, (classDayLoad.get(`${task.assignment.classId}__${cand.day}`) ?? 0) - task.size)
    );
    teacherDayLoad.set(
      `${task.teacher.id}__${cand.day}`,
      Math.max(0, (teacherDayLoad.get(`${task.teacher.id}__${cand.day}`) ?? 0) - task.size)
    );
  };

  const search = (placedJpSoFar: number, remainingTaskCount: number) => {
    if (solvedFully) return;
    nodesVisited++;
    if (nodesVisited > maxNodes || performance.now() - startMs > maxMs) return;

    if (placedJpSoFar > bestPlacedJp) {
      bestPlacedJp = placedJpSoFar;
      bestSchedule = { ...currentSchedule };
      bestUnplacedIndices = [];
      for (let i = 0; i < tasks.length; i++) {
        if (!placedTaskFlags[i]) bestUnplacedIndices.push(i);
      }
    }

    if (remainingTaskCount === 0) {
      solvedFully = true;
      return;
    }

    // MRV selection: pick unplaced task with smallest domain (tie-break by larger block size)
    let chosenIdx = -1;
    let chosenCandidates: CandidatePlacement[] = [];
    let minDomain = Infinity;
    let maxBlockOfMin = -1;

    for (let i = 0; i < tasks.length; i++) {
      if (placedTaskFlags[i]) continue;
      const cands = getValidPlacementsForTask(
        project,
        tasks[i],
        teacherBusy,
        classBusy,
        assignmentDayCount,
        classDayLoad,
        teacherDayLoad,
        randomize
      );
      if (cands.length === 0) {
        // Dead end for exact solve; backtrack immediately!
        return;
      }
      if (
        cands.length < minDomain ||
        (cands.length === minDomain && tasks[i].size > maxBlockOfMin)
      ) {
        minDomain = cands.length;
        maxBlockOfMin = tasks[i].size;
        chosenIdx = i;
        chosenCandidates = cands;
      }
    }

    if (chosenIdx === -1) return;

    const task = tasks[chosenIdx];
    placedTaskFlags[chosenIdx] = true;

    // Limit branching factor slightly when domain is huge to keep search snappy
    const branchLimit = chosenCandidates.length > 14 ? 14 : chosenCandidates.length;
    for (let c = 0; c < branchLimit; c++) {
      const cand = chosenCandidates[c];
      const groupId = `blk-${task.id}-${cand.day}-${cand.slotIds[0]}`;
      applyPlacement(task, cand, groupId);
      search(placedJpSoFar + task.size, remainingTaskCount - 1);
      if (solvedFully) return;
      revertPlacement(task, cand);
      if (nodesVisited > maxNodes || performance.now() - startMs > maxMs) break;
    }

    placedTaskFlags[chosenIdx] = false;
  };

  search(0, tasks.length);

  // If exact search couldn't place everything (e.g., truly impossible constraints),
  // run a greedy pass on top of bestSchedule to place any remaining feasible tasks
  if (!solvedFully && bestUnplacedIndices.length > 0) {
    const greedySchedule: ScheduleGrid = { ...bestSchedule };
    const occ = buildOccupancySets(greedySchedule);
    const gClassDayLoad = new Map<string, number>();
    const gTeacherDayLoad = new Map<string, number>();

    for (const [key, entry] of Object.entries(greedySchedule)) {
      const p = parseCellKey(key);
      if (!p) continue;
      gClassDayLoad.set(`${p.classId}__${p.day}`, (gClassDayLoad.get(`${p.classId}__${p.day}`) ?? 0) + 1);
      gTeacherDayLoad.set(`${entry.teacherId}__${p.day}`, (gTeacherDayLoad.get(`${entry.teacherId}__${p.day}`) ?? 0) + 1);
    }

    const stillUnplaced: number[] = [];
    // Try larger blocks first in greedy fallback
    const sortedRem = [...bestUnplacedIndices].sort((a, b) => tasks[b].size - tasks[a].size);

    for (const idx of sortedRem) {
      const task = tasks[idx];
      const cands = getValidPlacementsForTask(
        project,
        task,
        occ.teacherBusy,
        occ.classBusy,
        occ.assignmentDayCount,
        gClassDayLoad,
        gTeacherDayLoad,
        randomize
      );

      if (cands.length > 0) {
        const cand = cands[0];
        const groupId = `blk-${task.id}-${cand.day}-${cand.slotIds[0]}`;
        for (const slotId of cand.slotIds) {
          const k = makeCellKey(task.assignment.classId, cand.day, slotId);
          greedySchedule[k] = {
            assignmentId: task.assignment.id,
            classId: task.assignment.classId,
            subjectId: task.assignment.subjectId,
            teacherId: task.assignment.teacherId,
            locked: false,
            blockGroupId: task.size > 1 ? groupId : undefined,
          };
          occ.teacherBusy.add(`${task.teacher.id}__${cand.day}__${slotId}`);
          occ.classBusy.add(`${task.assignment.classId}__${cand.day}__${slotId}`);
        }
        occ.assignmentDayCount.set(
          `${task.assignment.id}__${cand.day}`,
          (occ.assignmentDayCount.get(`${task.assignment.id}__${cand.day}`) ?? 0) + task.size
        );
        gClassDayLoad.set(
          `${task.assignment.classId}__${cand.day}`,
          (gClassDayLoad.get(`${task.assignment.classId}__${cand.day}`) ?? 0) + task.size
        );
        gTeacherDayLoad.set(
          `${task.teacher.id}__${cand.day}`,
          (gTeacherDayLoad.get(`${task.teacher.id}__${cand.day}`) ?? 0) + task.size
        );
        bestPlacedJp += task.size;
      } else {
        stillUnplaced.push(idx);
      }
    }

    bestSchedule = greedySchedule;
    bestUnplacedIndices = stillUnplaced;
  }

  // Build diagnostics for unplaced tasks
  const finalOcc = buildOccupancySets(bestSchedule);
  const unplacedMap = new Map<string, UnplacedTaskDiagnostic>();
  for (const idx of bestUnplacedIndices) {
    const task = tasks[idx];
    const existing = unplacedMap.get(task.assignment.id);
    if (existing) {
      existing.unplacedJp += task.size;
    } else {
      unplacedMap.set(task.assignment.id, {
        assignmentId: task.assignment.id,
        classId: task.assignment.classId,
        className: task.className,
        subjectName: task.subjectName,
        teacherName: task.teacher.name,
        unplacedJp: task.size,
        blockSize: task.size,
        reason: diagnoseUnplacedTask(project, task, finalOcc.teacherBusy, finalOcc.classBusy),
      });
    }
  }

  return {
    schedule: bestSchedule,
    placedCount: bestPlacedJp,
    totalRequestedCount,
    unplaced: Array.from(unplacedMap.values()),
    elapsedMs: Math.round(performance.now() - startMs),
    layer: 'specialist',
  };
}

/**
 * LAYER 2: Auto-Fill Guru Kelas (role === 'classroom')
 * Preserves ALL locked cells AND all specialist cells (Layer 1).
 * Clears unlocked classroom-role cells and distributes remaining classroom JP evenly across the week,
 * respecting blockSize, maxPerDay, teacher availability, class dismissal, and break policy.
 */
export function generateClassroomLayer(
  project: ScheduleProject,
  options?: { randomize?: boolean }
): AutoGenerateResult {
  const startMs = performance.now();
  const randomize = options?.randomize ?? false;

  const teacherMap = new Map(project.teachers.map((t) => [t.id, t]));
  const classMap = new Map(project.classes.map((c) => [c.id, c]));
  const subjectMap = new Map(project.subjects.map((s) => [s.id, s]));

  // Keep locked cells + all specialist cells
  const workingSchedule: ScheduleGrid = {};
  for (const [key, entry] of Object.entries(project.schedule)) {
    const teacher = teacherMap.get(entry.teacherId);
    if (entry.locked || teacher?.role !== 'classroom') {
      workingSchedule[key] = { ...entry };
    }
  }

  const { teacherBusy, classBusy, assignmentDayCount, assignmentTotalCount } =
    buildOccupancySets(workingSchedule);

  const classDayLoad = new Map<string, number>();
  const teacherDayLoad = new Map<string, number>();
  for (const [key, entry] of Object.entries(workingSchedule)) {
    const p = parseCellKey(key);
    if (!p) continue;
    classDayLoad.set(`${p.classId}__${p.day}`, (classDayLoad.get(`${p.classId}__${p.day}`) ?? 0) + 1);
    teacherDayLoad.set(`${entry.teacherId}__${p.day}`, (teacherDayLoad.get(`${entry.teacherId}__${p.day}`) ?? 0) + 1);
  }

  let totalRequestedCount = 0;
  let totalPlacedCount = 0;
  const unplacedDiagnostics: UnplacedTaskDiagnostic[] = [];

  // Process each class independently (with shared teacherBusy in case a classroom teacher teaches >1 class)
  for (const cls of project.classes) {
    const classTasks: ChunkTask[] = [];
    const clsAssignments = project.assignments.filter((a) => {
      if (a.classId !== cls.id) return false;
      const t = teacherMap.get(a.teacherId);
      return t?.role === 'classroom';
    });

    for (const asg of clsAssignments) {
      const teacher = teacherMap.get(asg.teacherId)!;
      const alreadyPlaced = assignmentTotalCount.get(asg.id) ?? 0;
      const remaining = Math.max(0, asg.jpPerWeek - alreadyPlaced);
      totalRequestedCount += remaining;
      if (remaining <= 0) continue;

      const subj = subjectMap.get(asg.subjectId);
      const chunks = splitIntoChunks(remaining, asg.blockSize, asg.maxPerDay);
      chunks.forEach((size, idx) => {
        classTasks.push({
          id: `${asg.id}#${idx}`,
          assignment: asg,
          size,
          teacher,
          className: cls.name,
          subjectName: subj?.name ?? asg.subjectId,
        });
      });
    }

    // Sort larger blocks first, then subjects with more total JP
    classTasks.sort((a, b) => {
      if (b.size !== a.size) return b.size - a.size;
      return b.assignment.jpPerWeek - a.assignment.jpPerWeek;
    });

    const failedInClass: ChunkTask[] = [];

    for (const task of classTasks) {
      let cands = getValidPlacementsForTask(
        project,
        task,
        teacherBusy,
        classBusy,
        assignmentDayCount,
        classDayLoad,
        teacherDayLoad,
        randomize
      );

      if (cands.length > 0) {
        const cand = cands[0];
        const groupId = `blk-${task.id}-${cand.day}-${cand.slotIds[0]}`;
        for (const slotId of cand.slotIds) {
          const k = makeCellKey(task.assignment.classId, cand.day, slotId);
          workingSchedule[k] = {
            assignmentId: task.assignment.id,
            classId: task.assignment.classId,
            subjectId: task.assignment.subjectId,
            teacherId: task.assignment.teacherId,
            locked: false,
            blockGroupId: task.size > 1 ? groupId : undefined,
          };
          teacherBusy.add(`${task.teacher.id}__${cand.day}__${slotId}`);
          classBusy.add(`${task.assignment.classId}__${cand.day}__${slotId}`);
        }
        assignmentDayCount.set(
          `${task.assignment.id}__${cand.day}`,
          (assignmentDayCount.get(`${task.assignment.id}__${cand.day}`) ?? 0) + task.size
        );
        classDayLoad.set(
          `${task.assignment.classId}__${cand.day}`,
          (classDayLoad.get(`${task.assignment.classId}__${cand.day}`) ?? 0) + task.size
        );
        teacherDayLoad.set(
          `${task.teacher.id}__${cand.day}`,
          (teacherDayLoad.get(`${task.teacher.id}__${cand.day}`) ?? 0) + task.size
        );
        totalPlacedCount += task.size;
      } else if (task.size > 1) {
        // Fallback for classroom teacher: try splitting the chunk into 1-JP pieces so empty single slots get utilized!
        let placedSub = 0;
        for (let s = 0; s < task.size; s++) {
          const singleTask: ChunkTask = { ...task, id: `${task.id}-s${s}`, size: 1 };
          cands = getValidPlacementsForTask(
            project,
            singleTask,
            teacherBusy,
            classBusy,
            assignmentDayCount,
            classDayLoad,
            teacherDayLoad,
            randomize
          );
          if (cands.length > 0) {
            const cand = cands[0];
            const slotId = cand.slotIds[0];
            const k = makeCellKey(task.assignment.classId, cand.day, slotId);
            workingSchedule[k] = {
              assignmentId: task.assignment.id,
              classId: task.assignment.classId,
              subjectId: task.assignment.subjectId,
              teacherId: task.assignment.teacherId,
              locked: false,
            };
            teacherBusy.add(`${task.teacher.id}__${cand.day}__${slotId}`);
            classBusy.add(`${task.assignment.classId}__${cand.day}__${slotId}`);
            assignmentDayCount.set(
              `${task.assignment.id}__${cand.day}`,
              (assignmentDayCount.get(`${task.assignment.id}__${cand.day}`) ?? 0) + 1
            );
            classDayLoad.set(
              `${task.assignment.classId}__${cand.day}`,
              (classDayLoad.get(`${task.assignment.classId}__${cand.day}`) ?? 0) + 1
            );
            teacherDayLoad.set(
              `${task.teacher.id}__${cand.day}`,
              (teacherDayLoad.get(`${task.teacher.id}__${cand.day}`) ?? 0) + 1
            );
            totalPlacedCount += 1;
            placedSub += 1;
          }
        }
        if (placedSub < task.size) {
          failedInClass.push({ ...task, size: task.size - placedSub });
        }
      } else {
        failedInClass.push(task);
      }
    }

    // Second pass for any failed single slots by gently relaxing maxPerDay (only if class still has free active slots)
    for (const task of failedInClass) {
      let remaining = task.size;
      for (const day of project.timeConfig.activeDays) {
        if (remaining <= 0) break;
        if (task.teacher.availability.blockedDays.includes(day)) continue;
        const windows = getCandidateBlockWindows(project.timeConfig, task.assignment.classId, day, 1);
        for (const [slotId] of windows) {
          if (remaining <= 0) break;
          if (!isTeacherAvailableAt(task.teacher, day, slotId)) continue;
          if (classBusy.has(`${task.assignment.classId}__${day}__${slotId}`)) continue;
          if (teacherBusy.has(`${task.teacher.id}__${day}__${slotId}`)) continue;

          const k = makeCellKey(task.assignment.classId, day, slotId);
          workingSchedule[k] = {
            assignmentId: task.assignment.id,
            classId: task.assignment.classId,
            subjectId: task.assignment.subjectId,
            teacherId: task.assignment.teacherId,
            locked: false,
          };
          teacherBusy.add(`${task.teacher.id}__${day}__${slotId}`);
          classBusy.add(`${task.assignment.classId}__${day}__${slotId}`);
          totalPlacedCount += 1;
          remaining -= 1;
        }
      }

      if (remaining > 0) {
        const clsObj = classMap.get(task.assignment.classId);
        unplacedDiagnostics.push({
          assignmentId: task.assignment.id,
          classId: task.assignment.classId,
          className: clsObj?.name ?? task.className,
          subjectName: task.subjectName,
          teacherName: task.teacher.name,
          unplacedJp: remaining,
          blockSize: task.size,
          reason: `Slot aktif di ${clsObj?.name ?? task.className} sudah penuh atau guru kelas tidak tersedia di sisa slot.`,
        });
      }
    }
  }

  return {
    schedule: workingSchedule,
    placedCount: totalPlacedCount,
    totalRequestedCount,
    unplaced: unplacedDiagnostics,
    elapsedMs: Math.round(performance.now() - startMs),
    layer: 'classroom',
  };
}
