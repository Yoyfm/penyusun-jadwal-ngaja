import type {
  DayKey,
  FixedSlotOverride,
  SlotRow,
  TimeConfig,
} from '../types/schedule';

export interface ComputedSlotTime {
  slotId: string;
  startTime: string;
  endTime: string;
  rangeLabel: string;
}

export function makeCellKey(classId: string, day: DayKey, slotId: string): string {
  return `${classId}__${day}__${slotId}`;
}

export function parseCellKey(key: string): { classId: string; day: DayKey; slotId: string } | null {
  const parts = key.split('__');
  if (parts.length !== 3) return null;
  return {
    classId: parts[0],
    day: parts[1] as DayKey,
    slotId: parts[2],
  };
}

export function parseMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number.parseInt(hStr || '7', 10);
  const m = Number.parseInt(mStr || '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 7 * 60;
  return h * 60 + m;
}

export function formatMinutes(totalMinutes: number): string {
  const normalized = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeSlotTimes(timeConfig: TimeConfig): Record<string, ComputedSlotTime> {
  const result: Record<string, ComputedSlotTime> = {};
  let cursor = parseMinutes(timeConfig.startTime);

  const sorted = [...timeConfig.slotRows].sort((a, b) => a.order - b.order);
  for (const row of sorted) {
    const start = formatMinutes(cursor);
    const dur = Math.max(5, row.durationMinutes || timeConfig.defaultJpDuration || 35);
    const end = formatMinutes(cursor + dur);
    result[row.id] = {
      slotId: row.id,
      startTime: start,
      endTime: end,
      rangeLabel: `${start}–${end}`,
    };
    cursor += dur;
  }
  return result;
}

export function getSortedSlotRows(timeConfig: TimeConfig): SlotRow[] {
  return [...timeConfig.slotRows].sort((a, b) => a.order - b.order);
}

export function getLessonSlotRows(timeConfig: TimeConfig): SlotRow[] {
  return getSortedSlotRows(timeConfig).filter((r) => r.kind === 'lesson');
}

export function isClassDismissed(
  timeConfig: TimeConfig,
  classId: string,
  day: DayKey,
  slotId: string
): boolean {
  const dismissed = timeConfig.classDismissedSlots[classId]?.[day];
  if (!dismissed || dismissed.length === 0) return false;
  return dismissed.includes(slotId);
}

export function getFixedOverride(
  timeConfig: TimeConfig,
  classId: string,
  day: DayKey,
  slotId: string
): FixedSlotOverride | null {
  for (const ov of timeConfig.fixedOverrides) {
    if (ov.day === day && ov.slotId === slotId) {
      if (!ov.classIds || ov.classIds.length === 0 || ov.classIds.includes(classId)) {
        return ov;
      }
    }
  }
  return null;
}

export function getGlobalFixedOverride(
  timeConfig: TimeConfig,
  day: DayKey,
  slotId: string
): FixedSlotOverride | null {
  return (
    timeConfig.fixedOverrides.find(
      (ov) => ov.day === day && ov.slotId === slotId && (!ov.classIds || ov.classIds.length === 0)
    ) ?? null
  );
}

export function isSlotTeachableForClass(
  timeConfig: TimeConfig,
  classId: string,
  day: DayKey,
  slotRow: SlotRow
): boolean {
  if (slotRow.kind !== 'lesson') return false;
  if (isClassDismissed(timeConfig, classId, day, slotRow.id)) return false;
  if (getFixedOverride(timeConfig, classId, day, slotRow.id)) return false;
  return true;
}

/**
 * Returns contiguous segments of teachable lesson slotIds for a class on a given day.
 * - If allowBlockAcrossBreak is false, break rows split segments.
 * - Fixed overrides and dismissed slots ALWAYS split segments.
 */
export function getContiguousTeachingSegments(
  timeConfig: TimeConfig,
  classId: string,
  day: DayKey
): string[][] {
  const rows = getSortedSlotRows(timeConfig);
  const segments: string[][] = [];
  let current: string[] = [];

  for (const row of rows) {
    if (row.kind === 'break') {
      if (!timeConfig.allowBlockAcrossBreak) {
        if (current.length > 0) {
          segments.push(current);
          current = [];
        }
      }
      continue;
    }

    if (isSlotTeachableForClass(timeConfig, classId, day, row)) {
      current.push(row.id);
    } else if (current.length > 0) {
      segments.push(current);
      current = [];
    }
  }

  if (current.length > 0) {
    segments.push(current);
  }

  return segments;
}

/**
 * Finds all contiguous slices of length `blockSize` within a class's teachable segments on a given day.
 */
export function getCandidateBlockWindows(
  timeConfig: TimeConfig,
  classId: string,
  day: DayKey,
  blockSize: number
): string[][] {
  const size = Math.max(1, blockSize);
  const segments = getContiguousTeachingSegments(timeConfig, classId, day);
  const windows: string[][] = [];
  for (const seg of segments) {
    if (seg.length < size) continue;
    for (let i = 0; i <= seg.length - size; i++) {
      windows.push(seg.slice(i, i + size));
    }
  }
  return windows;
}
