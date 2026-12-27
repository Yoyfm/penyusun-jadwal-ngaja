import React, { useMemo, useState } from 'react';
import {
  Wand2,
  Layers,
  Lock,
  Unlock,
  X,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Eye,
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  Sparkles,
  Info,
} from 'lucide-react';
import type {
  CapacityReport,
  CellConflict,
  DayKey,
  ScheduleProject,
  UnplacedTaskDiagnostic,
} from '../types/schedule';
import { DAY_LABELS } from '../data/presets';
import { isTeacherAvailableAt } from '../engine/capacity';
import { generateClassroomLayer, generateSpecialistLayer } from '../engine/generator';
import {
  computeSlotTimes,
  getFixedOverride,
  getSortedSlotRows,
  isClassDismissed,
  makeCellKey,
} from '../engine/timeUtils';
import {
  getAssignmentPlacedCount,
  getSmartSuggestions,
  validateMoveOrSwap,
} from '../engine/validator';

interface Step3Props {
  project: ScheduleProject;
  capacityReport: CapacityReport;
  conflicts: CellConflict[];
  onUpdate: (updater: (prev: ScheduleProject) => ScheduleProject) => void;
  onPrev: () => void;
  onNext: () => void;
}

interface ToastMessage {
  type: 'success' | 'error' | 'info';
  text: string;
}

export const Step3ScheduleBoard: React.FC<Step3Props> = ({
  project,
  capacityReport,
  conflicts,
  onUpdate,
  onPrev,
  onNext,
}) => {
  const [compactMode, setCompactMode] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<'teachers' | 'classes'>('teachers');
  const [highlightedTeacherId, setHighlightedTeacherId] = useState<string | null>(null);
  const [selectedEmptyCell, setSelectedEmptyCell] = useState<{
    classId: string;
    day: DayKey;
    slotId: string;
  } | null>(null);
  const [swapSourceKey, setSwapSourceKey] = useState<string | null>(null);
  const [dragSourceKey, setDragSourceKey] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [lastDiagnostics, setLastDiagnostics] = useState<UnplacedTaskDiagnostic[]>([]);

  const sortedSlots = useMemo(() => getSortedSlotRows(project.timeConfig), [project.timeConfig]);
  const slotTimes = useMemo(() => computeSlotTimes(project.timeConfig), [project.timeConfig]);
  const teacherMap = useMemo(
    () => new Map(project.teachers.map((t) => [t.id, t])),
    [project.teachers]
  );
  const subjectMap = useMemo(
    () => new Map(project.subjects.map((s) => [s.id, s])),
    [project.subjects]
  );
  const conflictMap = useMemo(() => {
    const m = new Map<string, CellConflict[]>();
    for (const c of conflicts) {
      const list = m.get(c.cellKey) ?? [];
      list.push(c);
      m.set(c.cellKey, list);
    }
    return m;
  }, [conflicts]);

  const highlightedTeacher = highlightedTeacherId
    ? teacherMap.get(highlightedTeacherId) ?? null
    : null;

  const showToast = (type: ToastMessage['type'], text: string) => {
    setToast({ type, text });
  };

  // --- Auto-Generate Lapis 1 & 2 ---
  const handleGenerateLayer1 = () => {
    const res = generateSpecialistLayer(project, { randomize: true });
    onUpdate((prev) => ({ ...prev, schedule: res.schedule }));
    setLastDiagnostics(res.unplaced);
    setSwapSourceKey(null);
    setSelectedEmptyCell(null);

    if (res.totalRequestedCount === 0) {
      showToast('info', 'Semua JP Guru Mapel Keliling sudah terpenuhi (atau terkunci).');
    } else if (res.unplaced.length === 0) {
      showToast(
        'success',
        `Lapis 1 sukses! ${res.placedCount}/${res.totalRequestedCount} JP Guru Mapel Keliling terpasang tanpa bentrok (${res.elapsedMs} ms).`
      );
    } else {
      showToast(
        'error',
        `Lapis 1 parsial: ${res.placedCount}/${res.totalRequestedCount} JP terpasang. ${res.unplaced.length} tugas belum muat—lihat detail diagnosis di bawah.`
      );
    }
  };

  const handleGenerateLayer2 = () => {
    const res = generateClassroomLayer(project, { randomize: true });
    onUpdate((prev) => ({ ...prev, schedule: res.schedule }));
    setLastDiagnostics(res.unplaced);
    setSwapSourceKey(null);
    setSelectedEmptyCell(null);

    if (res.totalRequestedCount === 0) {
      showToast('info', 'Semua JP Guru Kelas sudah terpenuhi.');
    } else if (res.unplaced.length === 0) {
      showToast(
        'success',
        `Lapis 2 sukses! ${res.placedCount}/${res.totalRequestedCount} JP Guru Kelas terisi merata sepanjang minggu (${res.elapsedMs} ms).`
      );
    } else {
      showToast(
        'error',
        `Lapis 2 parsial: ${res.placedCount}/${res.totalRequestedCount} JP terpasang. Lihat diagnosis di bawah.`
      );
    }
  };

  // --- Selective Reset ---
  const handleResetSelective = (mode: 'classroom' | 'unlocked' | 'all') => {
    setSwapSourceKey(null);
    setSelectedEmptyCell(null);
    setLastDiagnostics([]);

    if (mode === 'all') {
      if (!window.confirm('Hapus seluruh isi papan jadwal termasuk sel terkunci?')) return;
      onUpdate((prev) => ({ ...prev, schedule: {} }));
      showToast('info', 'Seluruh papan jadwal dikosongkan.');
      return;
    }

    if (mode === 'unlocked') {
      onUpdate((prev) => ({
        ...prev,
        schedule: Object.fromEntries(
          Object.entries(prev.schedule).filter(([, entry]) => entry.locked)
        ),
      }));
      showToast('info', 'Semua sel yang tidak dikunci berhasil dibersihkan.');
      return;
    }

    // classroom only (keep locked + specialist)
    onUpdate((prev) => ({
      ...prev,
      schedule: Object.fromEntries(
        Object.entries(prev.schedule).filter(([, entry]) => {
          const t = teacherMap.get(entry.teacherId);
          return entry.locked || t?.role !== 'classroom';
        })
      ),
    }));
    showToast('info', 'Jadwal Guru Kelas (tidak terkunci) di-reset. Jadwal Guru Keliling tetap aman.');
  };

  // --- Cell Actions ---
  const handlePlaceSuggestion = (
    assignmentId: string,
    classId: string,
    day: DayKey,
    slotIds: string[]
  ) => {
    const asg = project.assignments.find((a) => a.id === assignmentId);
    if (!asg) return;
    const groupId = slotIds.length > 1 ? `man-${assignmentId}-${day}-${slotIds[0]}` : undefined;
    onUpdate((prev) => {
      const next = { ...prev.schedule };
      for (const sid of slotIds) {
        next[makeCellKey(classId, day, sid)] = {
          assignmentId: asg.id,
          classId: asg.classId,
          subjectId: asg.subjectId,
          teacherId: asg.teacherId,
          locked: false,
          blockGroupId: groupId,
        };
      }
      return { ...prev, schedule: next };
    });
    setSelectedEmptyCell(null);
    showToast(
      'success',
      `Berhasil menempatkan ${slotIds.length} JP (${subjectMap.get(asg.subjectId)?.code ?? ''}).`
    );
  };

  const handleToggleLock = (cellKey: string) => {
    onUpdate((prev) => {
      const existing = prev.schedule[cellKey];
      if (!existing) return prev;
      return {
        ...prev,
        schedule: {
          ...prev.schedule,
          [cellKey]: { ...existing, locked: !existing.locked },
        },
      };
    });
  };

  const handleDeleteCell = (cellKey: string) => {
    onUpdate((prev) => {
      const existing = prev.schedule[cellKey];
      if (!existing || existing.locked) return prev;
      const next = { ...prev.schedule };
      delete next[cellKey];
      return { ...prev, schedule: next };
    });
    if (swapSourceKey === cellKey) setSwapSourceKey(null);
  };

  const executeMoveOrSwap = (sourceKey: string, targetKey: string) => {
    if (sourceKey === targetKey) {
      setSwapSourceKey(null);
      return;
    }
    const validation = validateMoveOrSwap(project, project.schedule, sourceKey, targetKey);
    if (!validation.valid) {
      showToast('error', validation.reason ?? 'Tidak dapat memindahkan/menukar sel ini.');
      setSwapSourceKey(null);
      return;
    }

    onUpdate((prev) => {
      const next = { ...prev.schedule };
      const src = next[sourceKey];
      const dst = next[targetKey];
      if (!src) return prev;
      if (dst) {
        next[targetKey] = { ...src };
        next[sourceKey] = { ...dst };
      } else {
        next[targetKey] = { ...src };
        delete next[sourceKey];
      }
      return { ...prev, schedule: next };
    });
    setSwapSourceKey(null);
    showToast('success', 'Jadwal berhasil dipindahkan/ditukar tanpa bentrok.');
  };

  // Smart suggestions for clicked empty cell
  const smartSuggestions = useMemo(() => {
    if (!selectedEmptyCell) return [];
    return getSmartSuggestions(
      project,
      selectedEmptyCell.classId,
      selectedEmptyCell.day,
      selectedEmptyCell.slotId
    );
  }, [project, selectedEmptyCell]);

  const totalAssignedJp = project.assignments.reduce((s, a) => s + a.jpPerWeek, 0);
  const totalScheduledJp = Object.keys(project.schedule).length;

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <section className="card-3d rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleGenerateLayer1}
              disabled={project.classes.length === 0 || project.assignments.length === 0}
              className="btn-3d-emerald inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold disabled:opacity-40 sm:text-sm"
            >
              <Wand2 className="h-4 w-4" />
              Lapis 1: Auto-Generate Guru Keliling
            </button>

            <button
              type="button"
              onClick={handleGenerateLayer2}
              disabled={project.classes.length === 0 || project.assignments.length === 0}
              className="btn-3d-blue inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold disabled:opacity-40 sm:text-sm"
            >
              <Layers className="h-4 w-4" />
              Lapis 2: Auto-Fill Guru Kelas
            </button>

            <div className="flex items-center gap-1 rounded-2xl border border-white/90 bg-slate-100/80 p-1 shadow-inner">
              <button
                type="button"
                onClick={() => handleResetSelective('classroom')}
                title="Hapus hanya jadwal Guru Kelas yang belum dikunci"
                className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-white hover:text-slate-900"
              >
                Reset Guru Kelas
              </button>
              <button
                type="button"
                onClick={() => handleResetSelective('unlocked')}
                title="Hapus semua sel tidak terkunci"
                className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-white hover:text-slate-900"
              >
                Reset Non-Lock
              </button>
              <button
                type="button"
                onClick={() => handleResetSelective('all')}
                title="Kosongkan semua jadwal"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
              >
                <RotateCcw className="h-3 w-3" /> Semua
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-xl border border-slate-200/80 bg-white/90 px-3 py-1.5 text-xs font-extrabold text-slate-700 shadow-xs">
              Terisi: {totalScheduledJp} / {totalAssignedJp} JP
            </span>
            <button
              type="button"
              onClick={() => setCompactMode((v) => !v)}
              className="btn-3d-white inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-slate-700"
            >
              <Eye className="h-3.5 w-3.5" />
              {compactMode ? 'Mode Ringkas' : 'Mode Lengkap'}
            </button>
          </div>
        </div>

        {/* Active Swap Mode hint */}
        {swapSourceKey && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-medium text-indigo-800">
            <span className="inline-flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4" />
              <strong>Mode Tukar / Pindah aktif:</strong> Klik sel kosong atau sel lain di{' '}
              <u>kelas yang sama</u> untuk menukar posisi (dijaga anti-bentrok).
            </span>
            <button
              type="button"
              onClick={() => setSwapSourceKey(null)}
              className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-100"
            >
              Batal
            </button>
          </div>
        )}

        {/* Toast Feedback */}
        {toast && (
          <div
            className={`mt-3 flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : toast.type === 'error'
                ? 'border-red-300 bg-red-50 text-red-800'
                : 'border-sky-200 bg-sky-50 text-sky-800'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : toast.type === 'error' ? (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              ) : (
                <Info className="h-4 w-4 shrink-0" />
              )}
              {toast.text}
            </span>
            <button type="button" onClick={() => setToast(null)} className="ml-2 opacity-60 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Conflicts or Unplaced Diagnostics */}
        {(conflicts.length > 0 || lastDiagnostics.length > 0) && (
          <div className="mt-3 space-y-2">
            {conflicts.length > 0 && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800">
                <p className="mb-1 font-bold">
                  Terdeteksi {conflicts.length} Pelanggaran Aturan Jadwal:
                </p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {conflicts.slice(0, 6).map((c, idx) => (
                    <li key={`${c.cellKey}-${idx}`}>{c.message}</li>
                  ))}
                  {conflicts.length > 6 && (
                    <li>...dan {conflicts.length - 6} pelanggaran lainnya (disorot merah di grid).</li>
                  )}
                </ul>
              </div>
            )}

            {lastDiagnostics.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="mb-1 font-bold">
                  Diagnosis JP Belum Terjadwal ({lastDiagnostics.length} item):
                </p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {lastDiagnostics.map((d) => (
                    <li key={d.assignmentId}>
                      <strong>
                        {d.subjectName} — {d.className} ({d.teacherName})
                      </strong>{' '}
                      [kurang {d.unplacedJp} JP]: {d.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main Split: Sidebar Tracker + Master Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left Sidebar: Progress Tracker & Teacher Highlighter */}
        <aside className="card-3d rounded-3xl p-4 xl:col-span-3">
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSidebarTab('teachers')}
              className={`rounded-lg py-1.5 text-xs font-bold transition ${
                sidebarTab === 'teachers' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Beban Guru
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('classes')}
              className={`rounded-lg py-1.5 text-xs font-bold transition ${
                sidebarTab === 'classes' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Sisa JP Kelas
            </button>
          </div>

          {sidebarTab === 'teachers' ? (
            <div className="space-y-1.5">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-[11px] font-medium text-slate-500">
                  Klik guru untuk sorot jadwal & hari liburnya
                </span>
                {highlightedTeacherId && (
                  <button
                    type="button"
                    onClick={() => setHighlightedTeacherId(null)}
                    className="text-[11px] font-bold text-blue-600 hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="max-h-[600px] space-y-1.5 overflow-y-auto pr-1">
                {capacityReport.teacherStats.map((stat) => {
                  const t = teacherMap.get(stat.teacherId);
                  if (!t) return null;
                  const pct =
                    stat.assignedJp > 0
                      ? Math.min(100, Math.round((stat.scheduledJp / stat.assignedJp) * 100))
                      : 0;
                  const isHighlighted = highlightedTeacherId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setHighlightedTeacherId((curr) => (curr === t.id ? null : t.id))
                      }
                      className={`w-full rounded-xl border p-2.5 text-left transition ${
                        isHighlighted
                          ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500/20'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            style={{ backgroundColor: t.color }}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white"
                          >
                            {t.initials}
                          </span>
                          <span className="truncate text-xs font-bold text-slate-800">{t.name}</span>
                        </div>
                        <span
                          className={`shrink-0 text-[11px] font-bold ${
                            stat.scheduledJp === stat.assignedJp && stat.assignedJp > 0
                              ? 'text-emerald-600'
                              : stat.isOverloaded
                              ? 'text-red-600'
                              : 'text-slate-600'
                          }`}
                        >
                          {stat.scheduledJp}/{stat.assignedJp}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              stat.scheduledJp === stat.assignedJp && stat.assignedJp > 0
                                ? '#10b981'
                                : t.color,
                          }}
                        />
                      </div>
                      {t.availability.blockedDays.length > 0 && (
                        <div className="mt-1 text-[10px] font-semibold text-red-600">
                          Libur: {t.availability.blockedDays.map((d) => DAY_LABELS[d]).join(', ')}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="max-h-[600px] space-y-3 overflow-y-auto pr-1">
              {project.classes.map((cls) => {
                const clsAsgs = project.assignments.filter((a) => a.classId === cls.id);
                return (
                  <div key={cls.id} className="rounded-xl border border-slate-200 p-2.5">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{cls.name}</span>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {clsAsgs.reduce((s, a) => s + getAssignmentPlacedCount(project.schedule, a.id), 0)}/
                        {clsAsgs.reduce((s, a) => s + a.jpPerWeek, 0)} JP
                      </span>
                    </div>
                    <div className="space-y-1">
                      {clsAsgs.map((asg) => {
                        const subj = subjectMap.get(asg.subjectId);
                        const placed = getAssignmentPlacedCount(project.schedule, asg.id);
                        const rem = asg.jpPerWeek - placed;
                        return (
                          <div
                            key={asg.id}
                            className="flex items-center justify-between text-[11px]"
                          >
                            <span className="truncate text-slate-700">{subj?.code ?? subj?.name}</span>
                            <span
                              className={`rounded px-1.5 py-0.5 font-bold ${
                                rem === 0
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : rem > 0
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {placed}/{asg.jpPerWeek}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Master Interactive Grid */}
        <div className="card-3d rounded-3xl p-3.5 xl:col-span-9">
          {project.classes.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-400">
              Belum ada kelas. Silakan muat Data Demo atau lengkapi Langkah 2 terlebih dahulu.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="w-20 border border-slate-700 px-2 py-2.5 text-left font-bold">
                      Hari
                    </th>
                    <th className="w-28 border border-slate-700 px-2 py-2.5 text-left font-bold">
                      Jam / Waktu
                    </th>
                    {project.classes.map((cls) => (
                      <th
                        key={cls.id}
                        className="border border-slate-700 px-2 py-2.5 text-center font-bold"
                      >
                        {cls.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {project.timeConfig.activeDays.map((day) => {
                    const isHighlightedTeacherDayOff =
                      highlightedTeacher?.availability.blockedDays.includes(day) ?? false;

                    return sortedSlots.map((row, rowIdx) => {
                      const timeRange = slotTimes[row.id]?.rangeLabel ?? '';
                      const isBreak = row.kind === 'break';

                      return (
                        <tr
                          key={`${day}-${row.id}`}
                          className={
                            isBreak
                              ? 'bg-amber-50/90'
                              : rowIdx % 2 === 0
                              ? 'bg-white'
                              : 'bg-slate-50/40'
                          }
                        >
                          {rowIdx === 0 && (
                            <td
                              rowSpan={sortedSlots.length}
                              className={`border border-slate-200 px-2 py-2 align-top font-bold ${
                                isHighlightedTeacherDayOff
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-slate-50 text-slate-800'
                              }`}
                            >
                              <div className="sticky top-20">
                                <div>{DAY_LABELS[day]}</div>
                                {isHighlightedTeacherDayOff && (
                                  <span className="mt-1 inline-block rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                    LIBUR {highlightedTeacher?.initials}
                                  </span>
                                )}
                              </div>
                            </td>
                          )}

                          <td className="border border-slate-200 px-2 py-1.5">
                            <div
                              className={`font-semibold ${
                                isBreak ? 'text-amber-800' : 'text-slate-700'
                              }`}
                            >
                              {row.label}
                            </div>
                            <div className="font-mono text-[10px] text-slate-400">{timeRange}</div>
                          </td>

                          {isBreak ? (
                            <td
                              colSpan={project.classes.length}
                              className="border border-slate-200 px-3 py-1 text-center text-[11px] font-semibold tracking-wide text-amber-800"
                            >
                              ☕ {row.label} ({row.durationMinutes} menit)
                            </td>
                          ) : (
                            project.classes.map((cls) => {
                              const cellKey = makeCellKey(cls.id, day, row.id);
                              const dismissed = isClassDismissed(
                                project.timeConfig,
                                cls.id,
                                day,
                                row.id
                              );
                              const fixed = getFixedOverride(
                                project.timeConfig,
                                cls.id,
                                day,
                                row.id
                              );
                              const entry = project.schedule[cellKey];
                              const cellConflicts = conflictMap.get(cellKey);
                              const isTeacherSlotBlocked =
                                highlightedTeacher !== null &&
                                !isTeacherAvailableAt(highlightedTeacher, day, row.id);

                              if (dismissed) {
                                return (
                                  <td
                                    key={cellKey}
                                    className="bg-striped-dismissed border border-slate-200 px-1.5 py-2 text-center text-[10px] font-medium italic text-slate-400"
                                  >
                                    Sudah Pulang
                                  </td>
                                );
                              }

                              if (fixed) {
                                return (
                                  <td
                                    key={cellKey}
                                    className="border border-slate-200 bg-sky-50/90 px-1.5 py-2 text-center text-[10px] font-bold text-sky-800"
                                  >
                                    {fixed.label}
                                  </td>
                                );
                              }

                              if (entry) {
                                const subj = subjectMap.get(entry.subjectId);
                                const tch = teacherMap.get(entry.teacherId);
                                const isMatchHighlight =
                                  highlightedTeacherId !== null &&
                                  entry.teacherId === highlightedTeacherId;
                                const isDimmed =
                                  highlightedTeacherId !== null && !isMatchHighlight;
                                const isSwapSelected = swapSourceKey === cellKey;
                                const hasConflict = (cellConflicts?.length ?? 0) > 0;

                                return (
                                  <td
                                    key={cellKey}
                                    draggable={!entry.locked}
                                    onDragStart={() => setDragSourceKey(cellKey)}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => {
                                      e.preventDefault();
                                      if (dragSourceKey) {
                                        executeMoveOrSwap(dragSourceKey, cellKey);
                                        setDragSourceKey(null);
                                      }
                                    }}
                                    onClick={() => {
                                      if (swapSourceKey) {
                                        executeMoveOrSwap(swapSourceKey, cellKey);
                                      } else if (!entry.locked) {
                                        setSwapSourceKey(cellKey);
                                      }
                                    }}
                                    title={
                                      hasConflict
                                        ? cellConflicts!.map((c) => c.message).join('\n')
                                        : `${subj?.name ?? ''} — ${tch?.name ?? ''}\n(Klik untuk tukar, atau seret ke slot lain di kelas yang sama)`
                                    }
                                    className={`group relative cursor-pointer border border-slate-200 p-1 align-middle transition ${
                                      hasConflict
                                        ? 'bg-red-100 ring-2 ring-inset ring-red-600'
                                        : isSwapSelected
                                        ? 'bg-indigo-100 ring-2 ring-inset ring-indigo-600'
                                        : isMatchHighlight
                                        ? 'ring-2 ring-inset ring-blue-600'
                                        : ''
                                    } ${isDimmed ? 'opacity-30' : ''}`}
                                  >
                                    <div
                                      style={{
                                        borderLeftColor: tch?.color ?? '#3b82f6',
                                        backgroundColor: hasConflict
                                          ? '#fee2e2'
                                          : `${tch?.color ?? '#3b82f6'}15`,
                                      }}
                                      className="rounded-md border-l-4 px-1.5 py-1 text-left"
                                    >
                                      <div className="flex items-start justify-between gap-1">
                                        <span className="truncate text-[11px] font-bold text-slate-900">
                                          {compactMode ? subj?.code : subj?.name}
                                        </span>
                                        <div className="flex shrink-0 items-center gap-0.5">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleToggleLock(cellKey);
                                            }}
                                            title={entry.locked ? 'Buka kunci sel' : 'Kunci sel (Lock)'}
                                            className={`rounded p-0.5 transition ${
                                              entry.locked
                                                ? 'text-amber-600 hover:bg-amber-100'
                                                : 'text-slate-400 opacity-0 hover:bg-white hover:text-slate-700 group-hover:opacity-100'
                                            }`}
                                          >
                                            {entry.locked ? (
                                              <Lock className="h-3 w-3" />
                                            ) : (
                                              <Unlock className="h-3 w-3" />
                                            )}
                                          </button>
                                          {!entry.locked && (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteCell(cellKey);
                                              }}
                                              title="Hapus dari slot"
                                              className="rounded p-0.5 text-slate-400 opacity-0 transition hover:bg-red-100 hover:text-red-600 group-hover:opacity-100"
                                            >
                                              <X className="h-3 w-3" />
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                      <div className="mt-0.5 flex items-center justify-between gap-1">
                                        <span
                                          style={{ color: tch?.color ?? '#334155' }}
                                          className="truncate text-[10px] font-bold"
                                        >
                                          {compactMode ? tch?.initials : tch?.name}
                                        </span>
                                        {hasConflict && (
                                          <AlertTriangle className="h-3 w-3 shrink-0 text-red-600" />
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                );
                              }

                              // Empty active cell
                              return (
                                <td
                                  key={cellKey}
                                  onDragOver={(e) => e.preventDefault()}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    if (dragSourceKey) {
                                      executeMoveOrSwap(dragSourceKey, cellKey);
                                      setDragSourceKey(null);
                                    }
                                  }}
                                  onClick={() => {
                                    if (swapSourceKey) {
                                      executeMoveOrSwap(swapSourceKey, cellKey);
                                    } else {
                                      setSelectedEmptyCell({ classId: cls.id, day, slotId: row.id });
                                    }
                                  }}
                                  className={`cursor-pointer border border-slate-200 px-1.5 py-2 text-center transition hover:bg-blue-50/70 ${
                                    isTeacherSlotBlocked ? 'bg-striped-off' : ''
                                  }`}
                                >
                                  <span className="text-[10px] font-medium text-slate-300 hover:text-blue-600">
                                    {isTeacherSlotBlocked
                                      ? `Blokir ${highlightedTeacher?.initials}`
                                      : swapSourceKey
                                      ? 'Pindah ke sini'
                                      : '+ Isi'}
                                  </span>
                                </td>
                              );
                            })
                          )}
                        </tr>
                      );
                    });
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Smart Suggestion Modal */}
      {selectedEmptyCell && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          onClick={() => setSelectedEmptyCell(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-600">
                  <Sparkles className="h-3.5 w-3.5" /> Smart Suggestion (Anti-Bentrok)
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {project.classes.find((c) => c.id === selectedEmptyCell.classId)?.name} •{' '}
                  {DAY_LABELS[selectedEmptyCell.day]} •{' '}
                  {sortedSlots.find((r) => r.id === selectedEmptyCell.slotId)?.label}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Hanya menampilkan guru & mapel yang <strong>sedang kosong</strong>, tidak libur,
                  dan masih punya <strong>sisa JP</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmptyCell(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {smartSuggestions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                Tidak ada guru/mapel tersedia untuk slot ini. Kemungkinan semua JP kelas ini sudah
                penuh, atau guru yang tersisa sedang mengajar di kelas lain / libur pada jam ini.
              </div>
            ) : (
              <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
                {smartSuggestions.map((sug) => (
                  <div
                    key={sug.assignment.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          style={{ backgroundColor: sug.teacher.color }}
                          className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                        >
                          {sug.subject.code}
                        </span>
                        <span className="truncate text-xs font-bold text-slate-900">
                          {sug.subject.name}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        {sug.teacher.name} ({sug.teacher.initials}) •{' '}
                        <span className="font-bold text-blue-700">Sisa {sug.remainingJp} JP</span>
                        {sug.assignment.blockSize > 1 && ` • Blok ${sug.assignment.blockSize} JP`}
                      </p>
                      {sug.warningNote && (
                        <p className="mt-0.5 text-[10px] font-medium text-amber-700">
                          ⚠ {sug.warningNote}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {sug.recommendedBlockSlotIds.length > 1 && sug.canFitFullBlock && (
                        <button
                          type="button"
                          onClick={() =>
                            handlePlaceSuggestion(
                              sug.assignment.id,
                              selectedEmptyCell.classId,
                              selectedEmptyCell.day,
                              sug.recommendedBlockSlotIds
                            )
                          }
                          className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700"
                        >
                          Isi Blok ({sug.recommendedBlockSlotIds.length} JP)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handlePlaceSuggestion(
                            sug.assignment.id,
                            selectedEmptyCell.classId,
                            selectedEmptyCell.day,
                            [selectedEmptyCell.slotId]
                          )
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                      >
                        Isi 1 JP
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer Nav */}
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
          Lanjut ke Pratinjau &amp; Cetak <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
