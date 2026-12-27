export type DayKey = 'senin' | 'selasa' | 'rabu' | 'kamis' | 'jumat' | 'sabtu';

export type DaySystem = 5 | 6;

export type TeacherRole = 'specialist' | 'classroom';

export type SlotRowKind = 'lesson' | 'break';

export type FixedActivityType = 'ceremony' | 'break' | 'habit' | 'p5' | 'other';

export type PaperSize = 'A4' | 'F4';

export type CurriculumFase = 'A' | 'B' | 'C' | 'custom';

export interface SchoolProfile {
  schoolName: string;
  npsn: string;
  address: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  principalName: string;
  principalNip: string;
  approvalCity: string;
  approvalDate: string; // YYYY-MM-DD
  logoDataUrl?: string; // Base64 image data URL
  educationLevel: 'SD' | 'SMP' | 'SMA' | 'Umum';
}

export interface SlotRow {
  id: string;
  order: number;
  label: string; // e.g. "JP 1", "Istirahat 1"
  kind: SlotRowKind;
  durationMinutes: number; // Flexible per row (default 35 for lesson, 15 for break)
  jpNumber?: number; // 1, 2, 3... only for lesson rows
}

export interface FixedSlotOverride {
  day: DayKey;
  slotId: string;
  label: string; // e.g. "Upacara Bendera", "Pembiasaan & Senam", "Kokurikuler (P5)"
  type: FixedActivityType;
  /** If empty or undefined, applies to all classes. Otherwise only listed classIds. */
  classIds?: string[];
}

export interface TimeConfig {
  daySystem: DaySystem;
  activeDays: DayKey[];
  startTime: string; // "07:00"
  defaultJpDuration: number; // 35 minutes (flexible for SMP/SMA: 40/45)
  slotRows: SlotRow[];
  fixedOverrides: FixedSlotOverride[];
  /**
   * Per-class, per-day last active slotId (inclusive) or explicit dismissed slotIds.
   * Stored as map: classDismissedSlots[classId][day] = array of slotIds where students have gone home.
   */
  classDismissedSlots: Record<string, Partial<Record<DayKey, string[]>>>;
  /** Whether consecutive JP blocks are allowed to span across a break row */
  allowBlockAcrossBreak: boolean;
}

export interface SchoolClass {
  id: string;
  name: string; // e.g. "Kelas 1", "Kelas 1A", "Kelas 4B"
  gradeLevel: number; // 1..6 (or 7..12 for SMP/SMA)
  fase: CurriculumFase;
  homeroomTeacherId?: string; // Optional link to classroom teacher
}

export interface TeacherAvailability {
  /** Full days blocked (hard constraint) */
  blockedDays: DayKey[];
  /** Specific slots blocked per day: blockedSlots[day] = [slotId, ...] */
  blockedSlots: Partial<Record<DayKey, string[]>>;
}

export interface Teacher {
  id: string;
  name: string;
  initials: string; // e.g. "AHM", "BUD"
  role: TeacherRole; // 'specialist' (Guru Mapel Keliling) | 'classroom' (Guru Kelas)
  color: string; // Hex color for badge/cell accent
  nip?: string;
  availability: TeacherAvailability;
}

export interface Subject {
  id: string;
  name: string;
  code: string; // Short code e.g. "MTK", "PAI", "PJOK"
  color: string; // Hex color
  isSpecialistDefault: boolean; // True for PAI, PJOK, B. Inggris, Mulok
}

/**
 * Teaching assignment linking a Class + Subject + Teacher with JP rules.
 * Dynamic structure: supports SD homeroom model AND SMP/SMA subject-teacher model seamlessly.
 */
export interface TeachingAssignment {
  id: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  jpPerWeek: number;
  /** Consecutive JP required per session (e.g., PJOK = 3, MTK = 2, regular = 1) */
  blockSize: number;
  /** Max JP allowed for this subject in a single day for this class */
  maxPerDay: number;
}

export interface ScheduleEntry {
  assignmentId: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  locked: boolean;
  /** Optional grouping ID when placed as a contiguous block */
  blockGroupId?: string;
}

/**
 * Cell key format: `${classId}__${day}__${slotId}`
 */
export type ScheduleGrid = Record<string, ScheduleEntry>;

export interface ScheduleProject {
  schemaVersion: '1.0';
  id: string;
  updatedAt: string;
  profile: SchoolProfile;
  timeConfig: TimeConfig;
  classes: SchoolClass[];
  teachers: Teacher[];
  subjects: Subject[];
  assignments: TeachingAssignment[];
  schedule: ScheduleGrid;
}

// --- Engine Diagnostic & Result Types ---

export interface CapacityIssue {
  id: string;
  severity: 'error' | 'warning';
  scope: 'teacher' | 'class' | 'block';
  targetId: string;
  targetName: string;
  requiredJp: number;
  availableSlots: number;
  message: string;
}

export interface TeacherCapacityStat {
  teacherId: string;
  teacherName: string;
  role: TeacherRole;
  assignedJp: number;
  scheduledJp: number;
  availableSlots: number;
  isOverloaded: boolean;
  blockedDaysCount: number;
}

export interface ClassCapacityStat {
  classId: string;
  className: string;
  assignedJp: number;
  scheduledJp: number;
  availableSlots: number;
  isOverloaded: boolean;
}

export interface CapacityReport {
  hasErrors: boolean;
  issues: CapacityIssue[];
  teacherStats: TeacherCapacityStat[];
  classStats: ClassCapacityStat[];
}

export interface CellConflict {
  cellKey: string;
  classId: string;
  day: DayKey;
  slotId: string;
  type:
    | 'teacher_double_booked'
    | 'teacher_day_off'
    | 'teacher_slot_off'
    | 'class_dismissed'
    | 'fixed_slot'
    | 'missing_assignment';
  message: string;
  relatedClassIds?: string[];
}

export interface SmartSuggestion {
  assignment: TeachingAssignment;
  subject: Subject;
  teacher: Teacher;
  remainingJp: number;
  placedTodayCount: number;
  canFitFullBlock: boolean;
  recommendedBlockSlotIds: string[];
  warningNote?: string;
}

export interface UnplacedTaskDiagnostic {
  assignmentId: string;
  classId: string;
  className: string;
  subjectName: string;
  teacherName: string;
  unplacedJp: number;
  blockSize: number;
  reason: string;
}

export interface AutoGenerateResult {
  schedule: ScheduleGrid;
  placedCount: number;
  totalRequestedCount: number;
  unplaced: UnplacedTaskDiagnostic[];
  elapsedMs: number;
  layer: 'specialist' | 'classroom';
}
