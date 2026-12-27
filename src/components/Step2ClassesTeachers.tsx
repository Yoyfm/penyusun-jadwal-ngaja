import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Users,
  BookOpen,
  School,
  Sparkles,
  CalendarOff,
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { Icon3DShield } from './Icons3D';
import type {
  CapacityReport,
  CurriculumFase,
  DayKey,
  ScheduleProject,
  SchoolClass,
  Subject,
  Teacher,
  TeacherRole,
  TeachingAssignment,
} from '../types/schedule';
import {
  ALL_DAYS,
  DAY_LABELS,
  KURIKULUM_MERDEKA_PRESETS,
  TEACHER_COLORS,
} from '../data/presets';
import { computeSlotTimes, getLessonSlotRows } from '../engine/timeUtils';

interface Step2Props {
  project: ScheduleProject;
  capacityReport: CapacityReport;
  onUpdate: (updater: (prev: ScheduleProject) => ScheduleProject) => void;
  onPrev: () => void;
  onNext: () => void;
}

type SubTab = 'teachers' | 'classes' | 'assignments';

export const Step2ClassesTeachers: React.FC<Step2Props> = ({
  project,
  capacityReport,
  onUpdate,
  onPrev,
  onNext,
}) => {
  const [activeTab, setActiveTab] = useState<SubTab>('teachers');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(
    project.teachers[0]?.id ?? ''
  );
  const [selectedClassId, setSelectedClassId] = useState<string>(project.classes[0]?.id ?? '');

  // New Teacher form
  const [newTName, setNewTName] = useState('');
  const [newTInitials, setNewTInitials] = useState('');
  const [newTRole, setNewTRole] = useState<TeacherRole>('specialist');
  const [newTColor, setNewTColor] = useState(TEACHER_COLORS[0]);

  // New Class form
  const [newCName, setNewCName] = useState('');
  const [newCGrade, setNewCGrade] = useState(1);
  const [newCFase, setNewCFase] = useState<CurriculumFase>('A');
  const [newCHomeroomId, setNewCHomeroomId] = useState('');

  // New Subject form
  const [newSName, setNewSName] = useState('');
  const [newSCode, setNewSCode] = useState('');
  const [newSColor, setNewSColor] = useState(TEACHER_COLORS[5]);
  const [newSSpecialist, setNewSSpecialist] = useState(true);

  const lessonSlots = useMemo(() => getLessonSlotRows(project.timeConfig), [project.timeConfig]);
  const slotTimes = useMemo(() => computeSlotTimes(project.timeConfig), [project.timeConfig]);

  const activeTeacher =
    project.teachers.find((t) => t.id === selectedTeacherId) ?? project.teachers[0] ?? null;

  const activeClass =
    project.classes.find((c) => c.id === selectedClassId) ?? project.classes[0] ?? null;

  const teacherStatMap = useMemo(
    () => new Map(capacityReport.teacherStats.map((s) => [s.teacherId, s])),
    [capacityReport]
  );
  const classStatMap = useMemo(
    () => new Map(capacityReport.classStats.map((s) => [s.classId, s])),
    [capacityReport]
  );

  // --- Teacher Handlers ---
  const handleAddTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTName.trim()) return;
    const autoInit =
      newTInitials.trim().toUpperCase().slice(0, 4) ||
      newTName
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 3);
    const id = `tch-${Date.now()}`;
    const nextColor = TEACHER_COLORS[(project.teachers.length + 1) % TEACHER_COLORS.length];

    const created: Teacher = {
      id,
      name: newTName.trim(),
      initials: autoInit,
      role: newTRole,
      color: newTColor,
      availability: { blockedDays: [], blockedSlots: {} },
    };

    onUpdate((prev) => ({
      ...prev,
      teachers: [...prev.teachers, created],
    }));
    setSelectedTeacherId(id);
    setNewTName('');
    setNewTInitials('');
    setNewTColor(nextColor);
  };

  const handleUpdateTeacher = (teacherId: string, patch: Partial<Teacher>) => {
    onUpdate((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === teacherId ? { ...t, ...patch } : t)),
    }));
  };

  const handleDeleteTeacher = (teacherId: string) => {
    onUpdate((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== teacherId),
      assignments: prev.assignments.filter((a) => a.teacherId !== teacherId),
      schedule: Object.fromEntries(
        Object.entries(prev.schedule).filter(([, entry]) => entry.teacherId !== teacherId)
      ),
    }));
  };

  const toggleTeacherBlockedDay = (teacherId: string, day: DayKey) => {
    onUpdate((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => {
        if (t.id !== teacherId) return t;
        const exists = t.availability.blockedDays.includes(day);
        return {
          ...t,
          availability: {
            ...t.availability,
            blockedDays: exists
              ? t.availability.blockedDays.filter((d) => d !== day)
              : [...t.availability.blockedDays, day],
          },
        };
      }),
    }));
  };

  const toggleTeacherBlockedSlot = (teacherId: string, day: DayKey, slotId: string) => {
    onUpdate((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => {
        if (t.id !== teacherId) return t;
        const prevList = t.availability.blockedSlots[day] ?? [];
        const exists = prevList.includes(slotId);
        return {
          ...t,
          availability: {
            ...t.availability,
            blockedSlots: {
              ...t.availability.blockedSlots,
              [day]: exists ? prevList.filter((s) => s !== slotId) : [...prevList, slotId],
            },
          },
        };
      }),
    }));
  };

  // --- Class Handlers ---
  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCName.trim()) return;
    const id = `cls-${Date.now()}`;
    const created: SchoolClass = {
      id,
      name: newCName.trim(),
      gradeLevel: Math.max(1, newCGrade),
      fase: newCFase,
      homeroomTeacherId: newCHomeroomId || undefined,
    };
    onUpdate((prev) => ({
      ...prev,
      classes: [...prev.classes, created],
    }));
    setSelectedClassId(id);
    setNewCName('');
  };

  const handleDeleteClass = (classId: string) => {
    onUpdate((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== classId),
      assignments: prev.assignments.filter((a) => a.classId !== classId),
      schedule: Object.fromEntries(
        Object.entries(prev.schedule).filter(([, entry]) => entry.classId !== classId)
      ),
    }));
  };

  const handleApplyKurikulumPreset = (cls: SchoolClass, fase: Exclude<CurriculumFase, 'custom'>) => {
    const template = KURIKULUM_MERDEKA_PRESETS[fase];
    const classroomTeachers = project.teachers.filter((t) => t.role === 'classroom');
    const specialistTeachers = project.teachers.filter((t) => t.role === 'specialist');

    const defaultHomeroomId =
      cls.homeroomTeacherId || classroomTeachers[0]?.id || project.teachers[0]?.id;
    if (!defaultHomeroomId) {
      window.alert('Tambahkan minimal 1 guru terlebih dahulu di tab Daftar Guru.');
      return;
    }

    onUpdate((prev) => {
      const keptAssignments = prev.assignments.filter((a) => a.classId !== cls.id);
      const added: TeachingAssignment[] = template.map((item) => {
        const subj = prev.subjects.find((s) => s.id === item.subjectId);
        let teacherId = defaultHomeroomId;
        if (subj?.isSpecialistDefault && specialistTeachers.length > 0) {
          // Try matching by existing assignment for same subject, else first specialist
          const existingSameSubj = prev.assignments.find((a) => a.subjectId === item.subjectId);
          teacherId = existingSameSubj?.teacherId ?? specialistTeachers[0].id;
        }
        return {
          id: `asg-${cls.id}-${item.subjectId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          classId: cls.id,
          subjectId: item.subjectId,
          teacherId,
          jpPerWeek: item.jpPerWeek,
          blockSize: item.blockSize,
          maxPerDay: item.maxPerDay,
        };
      });

      return {
        ...prev,
        classes: prev.classes.map((c) => (c.id === cls.id ? { ...c, fase } : c)),
        assignments: [...keptAssignments, ...added],
      };
    });
  };

  // --- Subject & Assignment Handlers ---
  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSName.trim()) return;
    const code =
      newSCode.trim().toUpperCase().slice(0, 6) ||
      newSName.trim().slice(0, 4).toUpperCase();
    const created: Subject = {
      id: `subj-${Date.now()}`,
      name: newSName.trim(),
      code,
      color: newSColor,
      isSpecialistDefault: newSSpecialist,
    };
    onUpdate((prev) => ({
      ...prev,
      subjects: [...prev.subjects, created],
    }));
    setNewSName('');
    setNewSCode('');
    setNewSColor(TEACHER_COLORS[(project.subjects.length + 1) % TEACHER_COLORS.length]);
  };

  const handleAddAssignmentToClass = (classId: string, subjectId: string) => {
    const cls = project.classes.find((c) => c.id === classId);
    const subj = project.subjects.find((s) => s.id === subjectId);
    const defaultTeacher =
      (subj?.isSpecialistDefault
        ? project.teachers.find((t) => t.role === 'specialist')?.id
        : cls?.homeroomTeacherId) ?? project.teachers[0]?.id;

    if (!defaultTeacher) {
      window.alert('Tambahkan minimal 1 guru terlebih dahulu.');
      return;
    }

    onUpdate((prev) => ({
      ...prev,
      assignments: [
        ...prev.assignments,
        {
          id: `asg-${classId}-${subjectId}-${Date.now()}`,
          classId,
          subjectId,
          teacherId: defaultTeacher,
          jpPerWeek: 2,
          blockSize: 2,
          maxPerDay: 2,
        },
      ],
    }));
  };

  const handleUpdateAssignment = (
    assignmentId: string,
    patch: Partial<TeachingAssignment>
  ) => {
    onUpdate((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => {
        if (a.id !== assignmentId) return a;
        const merged = { ...a, ...patch };
        // Keep maxPerDay >= blockSize for consistency
        if (merged.maxPerDay < merged.blockSize) {
          merged.maxPerDay = merged.blockSize;
        }
        return merged;
      }),
      // If teacher changed on assignment, sync existing schedule cells for that assignment
      schedule:
        patch.teacherId !== undefined
          ? Object.fromEntries(
              Object.entries(prev.schedule).map(([k, entry]) =>
                entry.assignmentId === assignmentId
                  ? [k, { ...entry, teacherId: patch.teacherId! }]
                  : [k, entry]
              )
            )
          : prev.schedule,
    }));
  };

  const handleDeleteAssignment = (assignmentId: string) => {
    onUpdate((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== assignmentId),
      schedule: Object.fromEntries(
        Object.entries(prev.schedule).filter(([, entry]) => entry.assignmentId !== assignmentId)
      ),
    }));
  };

  const errors = capacityReport.issues.filter((i) => i.severity === 'error');
  const warnings = capacityReport.issues.filter((i) => i.severity === 'warning');

  return (
    <div className="space-y-5">
      {/* Live 2-Way Capacity Validation Banner */}
      <section
        className={`card-3d rounded-2xl p-4 sm:px-5 ${
          errors.length > 0
            ? '!border-rose-300 !bg-gradient-to-b !from-rose-50/95 !to-red-50/90'
            : warnings.length > 0
            ? '!border-amber-300 !bg-gradient-to-b !from-amber-50/95 !to-orange-50/85'
            : ''
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="shrink-0">
            <Icon3DShield
              className="h-9 w-9"
              variant={errors.length > 0 ? 'error' : warnings.length > 0 ? 'warning' : 'safe'}
            />
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <h3
                className={`text-sm font-extrabold sm:text-[15px] ${
                  errors.length > 0 ? 'text-rose-900' : 'text-slate-900'
                }`}
              >
                {errors.length > 0
                  ? `Peringatan Kapasitas JP (${errors.length} Masalah Kritis)`
                  : 'Validasi Kapasitas JP Guru & Kelas: Aman'}
              </h3>
              <span className="rounded-full border border-slate-200/90 bg-white/90 px-3 py-1 text-xs font-semibold text-slate-600 shadow-xs">
                {project.classes.length} Rombel • {project.teachers.length} Guru •{' '}
                {project.assignments.reduce((s, a) => s + a.jpPerWeek, 0)} Total JP
              </span>
            </div>

            {errors.length > 0 && (
              <ul className="space-y-1 text-xs font-medium text-rose-800">
                {errors.map((issue) => (
                  <li key={issue.id} className="flex items-start gap-1.5">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" />
                    <span>{issue.message}</span>
                  </li>
                ))}
              </ul>
            )}

            {warnings.length > 0 && (
              <ul className="space-y-1 text-xs text-amber-800">
                {warnings.map((issue) => (
                  <li key={issue.id} className="flex items-start gap-1.5">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    <span>{issue.message}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Sub-Tabs (3D Glossy Pill Tabs matching reference) */}
      <div className="flex flex-wrap gap-2.5">
        {[
          { id: 'teachers' as SubTab, label: `Guru & Ketersediaan (${project.teachers.length})`, icon: Users },
          { id: 'classes' as SubTab, label: `Rombel / Kelas (${project.classes.length})`, icon: School },
          { id: 'assignments' as SubTab, label: `Mapel & Beban JP (${project.assignments.length})`, icon: BookOpen },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold sm:text-sm ${
                active ? 'btn-3d-blue' : 'btn-3d-white text-slate-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: GURU & KETERSEDIAAN */}
      {activeTab === 'teachers' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Teacher list + Add form */}
          <div className="space-y-4 lg:col-span-5">
            <form
              onSubmit={handleAddTeacher}
              className="card-3d rounded-3xl p-5"
            >
              <h3 className="mb-3.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Tambah Guru Baru
              </h3>
              <div className="space-y-3">
                <input
                  type="text"
                  value={newTName}
                  onChange={(e) => setNewTName(e.target.value)}
                  placeholder="Nama lengkap guru (mis. Ahmad Fauzi, S.Pd.I)"
                  className="input-3d w-full rounded-xl px-3.5 py-2.5 text-xs"
                  required
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={newTInitials}
                    onChange={(e) => setNewTInitials(e.target.value.toUpperCase().slice(0, 4))}
                    placeholder="Inisial (AHM)"
                    className="input-3d rounded-xl px-3.5 py-2.5 text-xs uppercase"
                  />
                  <select
                    value={newTRole}
                    onChange={(e) => setNewTRole(e.target.value as TeacherRole)}
                    className="input-3d rounded-xl px-3 py-2.5 text-xs"
                  >
                    <option value="specialist">Guru Mapel Keliling</option>
                    <option value="classroom">Guru Kelas</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                  <div className="flex flex-wrap gap-2">
                    {TEACHER_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewTColor(c)}
                        style={{ backgroundColor: c }}
                        className={`orb-3d h-6 w-6 ${
                          newTColor === c
                            ? 'scale-110 ring-2 ring-blue-500 ring-offset-2'
                            : 'opacity-90 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="btn-3d-blue inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah
                  </button>
                </div>
              </div>
            </form>

            <div className="card-3d rounded-3xl p-4">
              <div className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                Daftar Guru (Klik untuk atur hari/jam libur)
              </div>
              <div className="max-h-[440px] space-y-1.5 overflow-y-auto pr-1">
                {project.teachers.length === 0 ? (
                  <p className="p-4 text-center text-xs text-slate-400">
                    Belum ada guru. Tambahkan guru di atas atau muat Data Demo.
                  </p>
                ) : (
                  project.teachers.map((t) => {
                    const stat = teacherStatMap.get(t.id);
                    const selected = activeTeacher?.id === t.id;
                    const blockedCount = t.availability.blockedDays.length;
                    const blockedSlotsCount = Object.values(t.availability.blockedSlots).reduce(
                      (sum, arr) => sum + (arr?.length ?? 0),
                      0
                    );
                    return (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTeacherId(t.id)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                          selected
                            ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500/20'
                            : stat?.isOverloaded
                            ? 'border-red-300 bg-red-50/60 hover:bg-red-50'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            style={{ backgroundColor: t.color }}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white shadow-xs"
                          >
                            {t.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900">{t.name}</p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px]">
                              <span
                                className={`rounded px-1.5 py-0.5 font-semibold ${
                                  t.role === 'specialist'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {t.role === 'specialist' ? 'Keliling' : 'Guru Kelas'}
                              </span>
                              {blockedCount > 0 && (
                                <span className="rounded bg-red-100 px-1.5 py-0.5 font-semibold text-red-700">
                                  Libur {blockedCount} hari
                                </span>
                              )}
                              {blockedSlotsCount > 0 && (
                                <span className="rounded bg-orange-100 px-1.5 py-0.5 font-semibold text-orange-700">
                                  {blockedSlotsCount} jam diblokir
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <div className="text-right">
                            <div
                              className={`text-xs font-bold ${
                                stat?.isOverloaded ? 'text-red-700' : 'text-slate-700'
                              }`}
                            >
                              {stat?.assignedJp ?? 0} / {stat?.availableSlots ?? 0} JP
                            </div>
                            <div className="text-[10px] text-slate-400">beban / slot</div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm(`Hapus guru ${t.name}?`)) {
                                handleDeleteTeacher(t.id);
                              }
                            }}
                            className="rounded p-1 text-slate-400 hover:bg-red-100 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right: Selected Teacher Availability Hard Constraints */}
          <div className="lg:col-span-7">
            {activeTeacher ? (
              <div className="card-3d rounded-3xl p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    <span
                      style={{ backgroundColor: activeTeacher.color }}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white"
                    >
                      {activeTeacher.initials}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{activeTeacher.name}</h3>
                      <p className="text-xs text-slate-500">
                        Aturan Ketersediaan (Hard Constraint) — Sistem mutlak menghormati blokir ini.
                      </p>
                    </div>
                  </div>

                  {(() => {
                    const stat = teacherStatMap.get(activeTeacher.id);
                    return (
                      <div
                        className={`rounded-xl px-3 py-1.5 text-right text-xs font-bold ${
                          stat?.isOverloaded
                            ? 'bg-red-100 text-red-700 ring-1 ring-red-300'
                            : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                        }`}
                      >
                        Beban {stat?.assignedJp ?? 0} JP / {stat?.availableSlots ?? 0} Slot Tersedia
                      </div>
                    );
                  })()}
                </div>

                {/* Quick Edit Role & Initials */}
                <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">Nama Guru</label>
                    <input
                      type="text"
                      value={activeTeacher.name}
                      onChange={(e) => handleUpdateTeacher(activeTeacher.id, { name: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">Inisial</label>
                    <input
                      type="text"
                      value={activeTeacher.initials}
                      onChange={(e) =>
                        handleUpdateTeacher(activeTeacher.id, {
                          initials: e.target.value.toUpperCase().slice(0, 4),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs uppercase"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">Peran</label>
                    <select
                      value={activeTeacher.role}
                      onChange={(e) =>
                        handleUpdateTeacher(activeTeacher.id, { role: e.target.value as TeacherRole })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="specialist">Guru Mapel Keliling (Lapis 1)</option>
                      <option value="classroom">Guru Kelas (Lapis 2)</option>
                    </select>
                  </div>
                </div>

                {/* Block Full Days */}
                <div className="mb-5">
                  <div className="mb-2 flex items-center gap-1.5">
                    <CalendarOff className="h-4 w-4 text-red-600" />
                    <h4 className="text-xs font-bold text-slate-800">
                      1. Blokir Hari Penuh (Hari Libur / Tidak Mengajar)
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ALL_DAYS.filter((d) => project.timeConfig.activeDays.includes(d.key)).map(
                      (d) => {
                        const isBlocked = activeTeacher.availability.blockedDays.includes(d.key);
                        return (
                          <button
                            key={d.key}
                            type="button"
                            onClick={() => toggleTeacherBlockedDay(activeTeacher.id, d.key)}
                            className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                              isBlocked
                                ? 'border-red-500 bg-red-600 text-white shadow-xs'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {d.label} {isBlocked ? '(LIBUR)' : ''}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Block Specific Slots */}
                <div>
                  <div className="mb-2 flex items-center gap-1.5">
                    <SlidersHorizontal className="h-4 w-4 text-orange-600" />
                    <h4 className="text-xs font-bold text-slate-800">
                      2. Blokir Jam Spesifik (Contoh: hanya bisa mulai jam ke-3 hari Senin)
                    </h4>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-center text-xs">
                      <thead className="bg-slate-50 text-slate-700">
                        <tr>
                          <th className="px-2.5 py-2 text-left font-bold">Jam</th>
                          {project.timeConfig.activeDays.map((day) => (
                            <th key={day} className="px-2 py-2 font-bold">
                              {DAY_LABELS[day]}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {lessonSlots.map((slot) => (
                          <tr key={slot.id}>
                            <td className="px-2.5 py-1.5 text-left">
                              <div className="font-semibold text-slate-800">{slot.label}</div>
                              <div className="font-mono text-[10px] text-slate-400">
                                {slotTimes[slot.id]?.startTime}
                              </div>
                            </td>
                            {project.timeConfig.activeDays.map((day) => {
                              const dayBlocked = activeTeacher.availability.blockedDays.includes(day);
                              const slotBlocked =
                                activeTeacher.availability.blockedSlots[day]?.includes(slot.id) ??
                                false;
                              return (
                                <td key={day} className="px-1.5 py-1.5">
                                  <button
                                    type="button"
                                    disabled={dayBlocked}
                                    onClick={() =>
                                      toggleTeacherBlockedSlot(activeTeacher.id, day, slot.id)
                                    }
                                    className={`w-full rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                                      dayBlocked
                                        ? 'cursor-not-allowed border-red-200 bg-red-100/80 text-red-500'
                                        : slotBlocked
                                        ? 'border-orange-400 bg-orange-500 text-white'
                                        : 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100'
                                    }`}
                                  >
                                    {dayBlocked ? 'Libur' : slotBlocked ? 'Blokir' : 'Bisa'}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
                Pilih atau tambahkan guru di sebelah kiri untuk mengatur ketersediaan mengajar.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ROMBEL / KELAS & PRESET KURIKULUM MERDEKA */}
      {activeTab === 'classes' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleAddClass}
            className="card-3d h-fit rounded-3xl p-5 lg:col-span-4"
          >
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
              Tambah Rombel / Kelas Dinamis
            </h3>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Rombel (bisa paralel: 1A, 1B, dst.)
                </label>
                <input
                  type="text"
                  value={newCName}
                  onChange={(e) => setNewCName(e.target.value)}
                  placeholder="Contoh: Kelas 1A"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Tingkat</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={newCGrade}
                    onChange={(e) => {
                      const g = Number(e.target.value) || 1;
                      setNewCGrade(g);
                      setNewCFase(g <= 2 ? 'A' : g <= 4 ? 'B' : g <= 6 ? 'C' : 'custom');
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Fase</label>
                  <select
                    value={newCFase}
                    onChange={(e) => setNewCFase(e.target.value as CurriculumFase)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="A">Fase A (Kls 1–2)</option>
                    <option value="B">Fase B (Kls 3–4)</option>
                    <option value="C">Fase C (Kls 5–6)</option>
                    <option value="custom">Kustom</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Wali / Guru Kelas (Opsional)
                </label>
                <select
                  value={newCHomeroomId}
                  onChange={(e) => setNewCHomeroomId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                >
                  <option value="">-- Pilih Guru Kelas --</option>
                  {project.teachers
                    .filter((t) => t.role === 'classroom')
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.initials})
                      </option>
                    ))}
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Rombel
              </button>
            </div>
          </form>

          <div className="card-3d rounded-3xl p-5 lg:col-span-8">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
              Daftar Rombel & Template Kurikulum Merdeka SD
            </h3>
            {project.classes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
                Belum ada rombel. Tambahkan di formulir kiri atau muat Demo 6 Kelas SD.
              </p>
            ) : (
              <div className="space-y-2.5">
                {project.classes.map((cls) => {
                  const stat = classStatMap.get(cls.id);
                  const homeroom = project.teachers.find((t) => t.id === cls.homeroomTeacherId);
                  return (
                    <div
                      key={cls.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                        stat?.isOverloaded
                          ? 'border-red-300 bg-red-50/70'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{cls.name}</span>
                          <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                            Fase {cls.fase}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              stat?.isOverloaded
                                ? 'bg-red-100 text-red-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {stat?.assignedJp ?? 0} / {stat?.availableSlots ?? 0} Slot Aktif
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Guru Kelas: {homeroom ? `${homeroom.name} (${homeroom.initials})` : 'Belum ditentukan'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(['A', 'B', 'C'] as const).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => handleApplyKurikulumPreset(cls, f)}
                            title={`Terapkan template Kurikulum Merdeka Fase ${f} ke ${cls.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                          >
                            <Sparkles className="h-3 w-3" /> Preset Fase {f}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Hapus ${cls.name}?`)) handleDeleteClass(cls.id);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-100 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MAPEL, BLOK JP & BEBAN PER KELAS */}
      {activeTab === 'assignments' && (
        <div className="space-y-5">
          {/* Add custom subject / Mulok */}
          <form
            onSubmit={handleAddSubject}
            className="card-3d flex flex-wrap items-end gap-3 rounded-3xl p-5"
          >
            <div className="min-w-[180px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tambah Mapel / Mulok Baru
              </label>
              <input
                type="text"
                value={newSName}
                onChange={(e) => setNewSName(e.target.value)}
                placeholder="Contoh: Bahasa Jawa / Tahfidz / Informatika"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                required
              />
            </div>
            <div className="w-24">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Kode</label>
              <input
                type="text"
                value={newSCode}
                onChange={(e) => setNewSCode(e.target.value.toUpperCase().slice(0, 6))}
                placeholder="B.JW"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Warna</label>
              <input
                type="color"
                value={newSColor}
                onChange={(e) => setNewSColor(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tipe Default</label>
              <select
                value={newSSpecialist ? 'specialist' : 'classroom'}
                onChange={(e) => setNewSSpecialist(e.target.value === 'specialist')}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="specialist">Guru Mapel Keliling</option>
                <option value="classroom">Guru Kelas</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Mapel
            </button>
          </form>

          {/* Class selector + assignments table */}
          <div className="card-3d rounded-3xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {project.classes.map((cls) => {
                  const stat = classStatMap.get(cls.id);
                  const active = activeClass?.id === cls.id;
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => setSelectedClassId(cls.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-blue-600 text-white shadow-xs'
                          : stat?.isOverloaded
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cls.name} ({stat?.assignedJp ?? 0}/{stat?.availableSlots ?? 0})
                    </button>
                  );
                })}
              </div>

              {activeClass && (
                <div className="flex items-center gap-2">
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        handleAddAssignmentToClass(activeClass.id, e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800"
                  >
                    <option value="">+ Tambah Mapel ke {activeClass.name}...</option>
                    {project.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {!activeClass ? (
              <p className="p-8 text-center text-xs text-slate-400">
                Belum ada kelas. Silakan buat kelas di tab Rombel / Kelas.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5 font-bold">Mata Pelajaran</th>
                      <th className="px-3 py-2.5 font-bold">Guru Pengampu</th>
                      <th className="px-3 py-2.5 text-center font-bold">JP / Minggu</th>
                      <th className="px-3 py-2.5 text-center font-bold">
                        Blok JP <span className="font-normal text-slate-400">(berurutan)</span>
                      </th>
                      <th className="px-3 py-2.5 text-center font-bold">Maks JP / Hari</th>
                      <th className="px-3 py-2.5 text-right font-bold">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {project.assignments
                      .filter((a) => a.classId === activeClass.id)
                      .map((asg) => {
                        const subj = project.subjects.find((s) => s.id === asg.subjectId);
                        const tch = project.teachers.find((t) => t.id === asg.teacherId);
                        return (
                          <tr key={asg.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-2">
                                <span
                                  style={{ backgroundColor: subj?.color ?? '#64748b' }}
                                  className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                                >
                                  {subj?.code ?? '?'}
                                </span>
                                <span className="font-semibold text-slate-800">
                                  {subj?.name ?? asg.subjectId}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-2">
                              <select
                                value={asg.teacherId}
                                onChange={(e) =>
                                  handleUpdateAssignment(asg.id, { teacherId: e.target.value })
                                }
                                className="w-full max-w-[230px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                              >
                                {project.teachers.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    [{t.initials}] {t.name} ({t.role === 'specialist' ? 'Keliling' : 'Kelas'})
                                  </option>
                                ))}
                              </select>
                              {tch?.role === 'specialist' && (
                                <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                  Lapis 1
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-center">
                              <input
                                type="number"
                                min={1}
                                max={20}
                                value={asg.jpPerWeek}
                                onChange={(e) =>
                                  handleUpdateAssignment(asg.id, {
                                    jpPerWeek: Math.max(1, Number(e.target.value) || 1),
                                  })
                                }
                                className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center font-bold"
                              />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <select
                                value={asg.blockSize}
                                onChange={(e) =>
                                  handleUpdateAssignment(asg.id, {
                                    blockSize: Number(e.target.value),
                                  })
                                }
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                              >
                                <option value={1}>1 JP (bebas)</option>
                                <option value={2}>2 JP berurutan</option>
                                <option value={3}>3 JP berurutan</option>
                                <option value={4}>4 JP berurutan</option>
                              </select>
                            </td>
                            <td className="px-3 py-2 text-center">
                              <input
                                type="number"
                                min={asg.blockSize}
                                max={8}
                                value={asg.maxPerDay}
                                onChange={(e) =>
                                  handleUpdateAssignment(asg.id, {
                                    maxPerDay: Math.max(
                                      asg.blockSize,
                                      Number(e.target.value) || asg.blockSize
                                    ),
                                  })
                                }
                                className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center"
                              />
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteAssignment(asg.id)}
                                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Navigation Footer */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onPrev}
          className="btn-3d-white inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold text-slate-700"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali
        </button>
        <button
          type="button"
          onClick={onNext}
          className="btn-3d-blue inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold"
        >
          Lanjut ke Papan Jadwal <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
