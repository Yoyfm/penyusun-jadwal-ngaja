import type {
  CurriculumFase,
  DayKey,
  ScheduleProject,
  SlotRow,
  Subject,
  Teacher,
  TeachingAssignment,
  TimeConfig,
} from '../types/schedule';

export const ALL_DAYS: { key: DayKey; label: string; short: string }[] = [
  { key: 'senin', label: 'Senin', short: 'Sen' },
  { key: 'selasa', label: 'Selasa', short: 'Sel' },
  { key: 'rabu', label: 'Rabu', short: 'Rab' },
  { key: 'kamis', label: 'Kamis', short: 'Kam' },
  { key: 'jumat', label: 'Jumat', short: 'Jum' },
  { key: 'sabtu', label: 'Sabtu', short: 'Sab' },
];

export const DAY_LABELS: Record<DayKey, string> = {
  senin: 'Senin',
  selasa: 'Selasa',
  rabu: 'Rabu',
  kamis: 'Kamis',
  jumat: 'Jumat',
  sabtu: 'Sabtu',
};

export const TEACHER_COLORS = [
  '#2563EB', // Blue
  '#059669', // Emerald
  '#D97706', // Amber
  '#7C3AED', // Violet
  '#DC2626', // Red
  '#0891B2', // Cyan
  '#DB2777', // Pink
  '#4F46E5', // Indigo
  '#16A34A', // Green
  '#EA580C', // Orange
  '#9333EA', // Purple
  '#0D9488', // Teal
];

export const DEFAULT_SUBJECTS: Subject[] = [
  { id: 'subj-pai', name: 'Pendidikan Agama & Budi Pekerti', code: 'PAI', color: '#059669', isSpecialistDefault: true },
  { id: 'subj-pjok', name: 'PJOK', code: 'PJOK', color: '#EA580C', isSpecialistDefault: true },
  { id: 'subj-bing', name: 'Bahasa Inggris', code: 'B.ING', color: '#7C3AED', isSpecialistDefault: true },
  { id: 'subj-mulok', name: 'Muatan Lokal (B. Daerah)', code: 'MULOK', color: '#0891B2', isSpecialistDefault: true },
  { id: 'subj-pp', name: 'Pendidikan Pancasila', code: 'PPKn', color: '#DC2626', isSpecialistDefault: false },
  { id: 'subj-bindo', name: 'Bahasa Indonesia', code: 'B.IND', color: '#2563EB', isSpecialistDefault: false },
  { id: 'subj-mtk', name: 'Matematika', code: 'MTK', color: '#4F46E5', isSpecialistDefault: false },
  { id: 'subj-ipas', name: 'IPAS', code: 'IPAS', color: '#16A34A', isSpecialistDefault: false },
  { id: 'subj-seni', name: 'Seni & Budaya', code: 'SENI', color: '#DB2777', isSpecialistDefault: false },
];

export interface CurriculumTemplateItem {
  subjectId: string;
  jpPerWeek: number;
  blockSize: number;
  maxPerDay: number;
}

/**
 * Preset Kurikulum Merdeka SD (dapat diedit bebas oleh pengguna)
 * - Fase A (Kelas 1-2): 27 JP Intrakurikuler aktif
 * - Fase B (Kelas 3-4): 34 JP Intrakurikuler aktif
 * - Fase C (Kelas 5-6): 34 JP Intrakurikuler aktif
 */
export const KURIKULUM_MERDEKA_PRESETS: Record<Exclude<CurriculumFase, 'custom'>, CurriculumTemplateItem[]> = {
  A: [
    { subjectId: 'subj-pai', jpPerWeek: 3, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-pjok', jpPerWeek: 3, blockSize: 3, maxPerDay: 3 },
    { subjectId: 'subj-mulok', jpPerWeek: 2, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-pp', jpPerWeek: 4, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-bindo', jpPerWeek: 6, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-mtk', jpPerWeek: 5, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-seni', jpPerWeek: 4, blockSize: 2, maxPerDay: 2 },
  ],
  B: [
    { subjectId: 'subj-pai', jpPerWeek: 3, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-pjok', jpPerWeek: 3, blockSize: 3, maxPerDay: 3 },
    { subjectId: 'subj-bing', jpPerWeek: 2, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-mulok', jpPerWeek: 2, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-pp', jpPerWeek: 4, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-bindo', jpPerWeek: 6, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-mtk', jpPerWeek: 5, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-ipas', jpPerWeek: 5, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-seni', jpPerWeek: 4, blockSize: 2, maxPerDay: 2 },
  ],
  C: [
    { subjectId: 'subj-pai', jpPerWeek: 3, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-pjok', jpPerWeek: 3, blockSize: 3, maxPerDay: 3 },
    { subjectId: 'subj-bing', jpPerWeek: 2, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-mulok', jpPerWeek: 2, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-pp', jpPerWeek: 4, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-bindo', jpPerWeek: 6, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-mtk', jpPerWeek: 5, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-ipas', jpPerWeek: 5, blockSize: 2, maxPerDay: 2 },
    { subjectId: 'subj-seni', jpPerWeek: 4, blockSize: 2, maxPerDay: 2 },
  ],
};

export function createDefaultSlotRows(jpDuration = 35): SlotRow[] {
  return [
    { id: 'slot-1', order: 1, label: 'Jam ke-1', kind: 'lesson', durationMinutes: jpDuration, jpNumber: 1 },
    { id: 'slot-2', order: 2, label: 'Jam ke-2', kind: 'lesson', durationMinutes: jpDuration, jpNumber: 2 },
    { id: 'slot-3', order: 3, label: 'Jam ke-3', kind: 'lesson', durationMinutes: jpDuration, jpNumber: 3 },
    { id: 'break-1', order: 4, label: 'Istirahat 1', kind: 'break', durationMinutes: 15 },
    { id: 'slot-4', order: 5, label: 'Jam ke-4', kind: 'lesson', durationMinutes: jpDuration, jpNumber: 4 },
    { id: 'slot-5', order: 6, label: 'Jam ke-5', kind: 'lesson', durationMinutes: jpDuration, jpNumber: 5 },
    { id: 'slot-6', order: 7, label: 'Jam ke-6', kind: 'lesson', durationMinutes: jpDuration, jpNumber: 6 },
    { id: 'break-2', order: 8, label: 'Istirahat 2', kind: 'break', durationMinutes: 15 },
    { id: 'slot-7', order: 9, label: 'Jam ke-7', kind: 'lesson', durationMinutes: jpDuration, jpNumber: 7 },
    { id: 'slot-8', order: 10, label: 'Jam ke-8', kind: 'lesson', durationMinutes: jpDuration, jpNumber: 8 },
  ];
}

export function createDefaultTimeConfig(): TimeConfig {
  return {
    daySystem: 5,
    activeDays: ['senin', 'selasa', 'rabu', 'kamis', 'jumat'],
    startTime: '07:00',
    defaultJpDuration: 35,
    slotRows: createDefaultSlotRows(35),
    fixedOverrides: [
      { day: 'senin', slotId: 'slot-1', label: 'Upacara Bendera', type: 'ceremony' },
      { day: 'jumat', slotId: 'slot-1', label: 'Pembiasaan / Senam', type: 'habit' },
      { day: 'kamis', slotId: 'slot-8', label: 'Kokurikuler (P5)', type: 'p5' },
    ],
    classDismissedSlots: {},
    allowBlockAcrossBreak: false,
  };
}

export function createBlankProject(): ScheduleProject {
  const today = new Date().toISOString().slice(0, 10);
  return {
    schemaVersion: '1.0',
    id: `proj-${Date.now()}`,
    updatedAt: new Date().toISOString(),
    profile: {
      schoolName: '',
      npsn: '',
      address: '',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      principalName: '',
      principalNip: '',
      approvalCity: '',
      approvalDate: today,
      educationLevel: 'SD',
    },
    timeConfig: createDefaultTimeConfig(),
    classes: [],
    teachers: [],
    subjects: DEFAULT_SUBJECTS.map((s) => ({ ...s })),
    assignments: [],
    schedule: {},
  };
}

/**
 * Demo 6 Kelas SD:
 * - Kelas 1-2 pulang lebih awal (slot-7 & slot-8 tidak aktif Senin-Kamis; Jumat slot-6,7,8 tidak aktif)
 * - Kelas 3-6 pulang lebih siang (Senin-Kamis sampai slot-8; Jumat sampai slot-5)
 * - Pak Ahmad (PAI): LIBUR 2 HARI PENUH (Selasa & Kamis) -> 18 JP dari 19 slot tersedia!
 * - Pak Budi (PJOK): Blok 3 JP berurutan tanpa kepotong istirahat -> 18 JP
 * - Bu Clara (B. Inggris): Blokir jam spesifik (tidak bisa Senin Jam ke-2 & ke-3) -> 8 JP
 * - Bu Dewi (Mulok): Guru keliling aktif Senin-Jumat -> 12 JP
 * - 6 Guru Kelas (Kelas 1 s.d. Kelas 6)
 */
export function createDemoProject(): ScheduleProject {
  const today = new Date().toISOString().slice(0, 10);

  const classes = [
    { id: 'cls-1', name: 'Kelas 1', gradeLevel: 1, fase: 'A' as CurriculumFase, homeroomTeacherId: 'tch-k1' },
    { id: 'cls-2', name: 'Kelas 2', gradeLevel: 2, fase: 'A' as CurriculumFase, homeroomTeacherId: 'tch-k2' },
    { id: 'cls-3', name: 'Kelas 3', gradeLevel: 3, fase: 'B' as CurriculumFase, homeroomTeacherId: 'tch-k3' },
    { id: 'cls-4', name: 'Kelas 4', gradeLevel: 4, fase: 'B' as CurriculumFase, homeroomTeacherId: 'tch-k4' },
    { id: 'cls-5', name: 'Kelas 5', gradeLevel: 5, fase: 'C' as CurriculumFase, homeroomTeacherId: 'tch-k5' },
    { id: 'cls-6', name: 'Kelas 6', gradeLevel: 6, fase: 'C' as CurriculumFase, homeroomTeacherId: 'tch-k6' },
  ];

  const teachers: Teacher[] = [
    {
      id: 'tch-pai',
      name: 'Ahmad Fauzi, S.Pd.I',
      initials: 'AHM',
      role: 'specialist',
      color: '#059669',
      nip: '19870412 201503 1 004',
      availability: {
        blockedDays: ['selasa', 'kamis'],
        blockedSlots: {},
      },
    },
    {
      id: 'tch-pjok',
      name: 'Budi Santoso, S.Pd',
      initials: 'BUD',
      role: 'specialist',
      color: '#EA580C',
      nip: '19891005 201902 1 002',
      availability: {
        blockedDays: [],
        blockedSlots: {},
      },
    },
    {
      id: 'tch-bing',
      name: 'Clara Wijaya, S.Pd',
      initials: 'CLA',
      role: 'specialist',
      color: '#7C3AED',
      nip: '19930618 202012 2 011',
      availability: {
        blockedDays: [],
        blockedSlots: {
          senin: ['slot-1', 'slot-2'],
        },
      },
    },
    {
      id: 'tch-mulok',
      name: 'Dewi Kartika, S.Pd',
      initials: 'DEW',
      role: 'specialist',
      color: '#0891B2',
      nip: '19910322 201902 2 007',
      availability: {
        blockedDays: [],
        blockedSlots: {},
      },
    },
    {
      id: 'tch-k1',
      name: 'Siti Aminah, S.Pd',
      initials: 'SIT',
      role: 'classroom',
      color: '#2563EB',
      nip: '19840814 201001 2 019',
      availability: { blockedDays: [], blockedSlots: {} },
    },
    {
      id: 'tch-k2',
      name: 'Rina Marlina, S.Pd',
      initials: 'RIN',
      role: 'classroom',
      color: '#DB2777',
      nip: '19861102 201402 2 003',
      availability: { blockedDays: [], blockedSlots: {} },
    },
    {
      id: 'tch-k3',
      name: 'Hendra Pratama, S.Pd',
      initials: 'HEN',
      role: 'classroom',
      color: '#4F46E5',
      nip: '19880227 201503 1 006',
      availability: { blockedDays: [], blockedSlots: {} },
    },
    {
      id: 'tch-k4',
      name: 'Nurul Hidayah, S.Pd',
      initials: 'NUR',
      role: 'classroom',
      color: '#16A34A',
      nip: '19900719 201902 2 005',
      availability: { blockedDays: [], blockedSlots: {} },
    },
    {
      id: 'tch-k5',
      name: 'Eko Prasetyo, S.Pd',
      initials: 'EKO',
      role: 'classroom',
      color: '#D97706',
      nip: '19850530 201101 1 008',
      availability: { blockedDays: [], blockedSlots: {} },
    },
    {
      id: 'tch-k6',
      name: 'Wulan Sari, S.Pd',
      initials: 'WUL',
      role: 'classroom',
      color: '#DC2626',
      nip: '19831211 200902 2 001',
      availability: { blockedDays: [], blockedSlots: {} },
    },
  ];

  // Jam pulang bertingkat:
  // Kelas 1 & 2: Senin-Kamis pulang setelah slot-6 (slot-7 & slot-8 dismissed); Jumat pulang setelah slot-5 (slot-6,7,8 dismissed)
  // Kelas 3-6: Senin-Kamis aktif sampai slot-8 (Kamis slot-8 = P5); Jumat pulang setelah slot-5 (slot-6,7,8 dismissed)
  const classDismissedSlots: TimeConfig['classDismissedSlots'] = {
    'cls-1': {
      senin: ['slot-7', 'slot-8'],
      selasa: ['slot-7', 'slot-8'],
      rabu: ['slot-7', 'slot-8'],
      kamis: ['slot-7', 'slot-8'],
      jumat: ['slot-6', 'slot-7', 'slot-8'],
    },
    'cls-2': {
      senin: ['slot-7', 'slot-8'],
      selasa: ['slot-7', 'slot-8'],
      rabu: ['slot-7', 'slot-8'],
      kamis: ['slot-7', 'slot-8'],
      jumat: ['slot-6', 'slot-7', 'slot-8'],
    },
    'cls-3': { jumat: ['slot-6', 'slot-7', 'slot-8'] },
    'cls-4': { jumat: ['slot-6', 'slot-7', 'slot-8'] },
    'cls-5': { jumat: ['slot-6', 'slot-7', 'slot-8'] },
    'cls-6': { jumat: ['slot-6', 'slot-7', 'slot-8'] },
  };

  const timeConfig: TimeConfig = {
    ...createDefaultTimeConfig(),
    fixedOverrides: [
      { day: 'senin', slotId: 'slot-1', label: 'Upacara Bendera', type: 'ceremony' },
      { day: 'jumat', slotId: 'slot-1', label: 'Pembiasaan & Senam', type: 'habit' },
      {
        day: 'kamis',
        slotId: 'slot-8',
        label: 'Kokurikuler (P5)',
        type: 'p5',
        classIds: ['cls-3', 'cls-4', 'cls-5', 'cls-6'],
      },
    ],
    classDismissedSlots,
    allowBlockAcrossBreak: false,
  };

  const specialistMap: Record<string, string> = {
    'subj-pai': 'tch-pai',
    'subj-pjok': 'tch-pjok',
    'subj-bing': 'tch-bing',
    'subj-mulok': 'tch-mulok',
  };

  const assignments: TeachingAssignment[] = [];
  for (const cls of classes) {
    const presetKey = cls.fase === 'custom' ? 'B' : cls.fase;
    const items = KURIKULUM_MERDEKA_PRESETS[presetKey];
    for (const item of items) {
      const teacherId = specialistMap[item.subjectId] ?? cls.homeroomTeacherId!;
      assignments.push({
        id: `asg-${cls.id}-${item.subjectId}`,
        classId: cls.id,
        subjectId: item.subjectId,
        teacherId,
        jpPerWeek: item.jpPerWeek,
        blockSize: item.blockSize,
        maxPerDay: item.maxPerDay,
      });
    }
  }

  return {
    schemaVersion: '1.0',
    id: 'demo-sd-6-kelas',
    updatedAt: new Date().toISOString(),
    profile: {
      schoolName: 'SD Negeri Nusantara 01',
      npsn: '20109988',
      address: 'Jl. Pendidikan No. 17, Kec. Cendekia, Kota Nusantara',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      principalName: 'Drs. H. Suryadi, M.Pd',
      principalNip: '19690510 199403 1 009',
      approvalCity: 'Nusantara',
      approvalDate: today,
      educationLevel: 'SD',
    },
    timeConfig,
    classes,
    teachers,
    subjects: DEFAULT_SUBJECTS.map((s) => ({ ...s })),
    assignments,
    schedule: {},
  };
}
