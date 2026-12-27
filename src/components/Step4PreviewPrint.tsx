import React, { useMemo, useState } from 'react';
import {
  Printer,
  FileSpreadsheet,
  Download,
  ArrowLeft,
  Grid3X3,
  GraduationCap,
  UserCheck,
  Loader2,
  FileText,
} from 'lucide-react';
import type { PaperSize, ScheduleProject, SchoolClass, Teacher } from '../types/schedule';
import { DAY_LABELS } from '../data/presets';
import {
  computeSlotTimes,
  getFixedOverride,
  getSortedSlotRows,
  isClassDismissed,
  makeCellKey,
} from '../engine/timeUtils';
import { exportScheduleToExcel } from '../utils/excelExport';

type PrintViewMode = 'master' | 'class' | 'teacher';

interface Step4Props {
  project: ScheduleProject;
  onExportJson: () => void;
  onPrev: () => void;
}

function formatIndoDate(iso: string): string {
  if (!iso) return '........................';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export const Step4PreviewPrint: React.FC<Step4Props> = ({ project, onExportJson, onPrev }) => {
  const [viewMode, setViewMode] = useState<PrintViewMode>('master');
  const [paperSize, setPaperSize] = useState<PaperSize>('F4');
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('ALL');
  const [exportingExcel, setExportingExcel] = useState(false);

  const { profile, timeConfig, classes, teachers, subjects, schedule } = project;
  const sortedSlots = useMemo(() => getSortedSlotRows(timeConfig), [timeConfig]);
  const slotTimes = useMemo(() => computeSlotTimes(timeConfig), [timeConfig]);
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const orientation = viewMode === 'master' ? 'landscape' : 'portrait';
  const pageSizeCss =
    paperSize === 'F4'
      ? orientation === 'landscape'
        ? '330mm 215mm'
        : '215mm 330mm'
      : orientation === 'landscape'
      ? 'A4 landscape'
      : 'A4 portrait';

  const handleExportExcel = async () => {
    try {
      setExportingExcel(true);
      await exportScheduleToExcel(project);
    } catch (err) {
      window.alert(
        `Gagal mengekspor Excel: ${err instanceof Error ? err.message : 'Terjadi kesalahan'}`
      );
    } finally {
      setExportingExcel(false);
    }
  };

  const renderKopSurat = (docTitle: string, subtitle?: string) => (
    <div className="mb-3 border-b-2 border-slate-900 pb-2.5">
      <div className="flex items-center justify-center gap-4">
        {profile.logoDataUrl && (
          <img
            src={profile.logoDataUrl}
            alt="Logo Sekolah"
            className="h-14 w-14 shrink-0 object-contain"
          />
        )}
        <div className="text-center">
          <h2 className="text-base font-extrabold uppercase tracking-wide text-slate-900 sm:text-lg">
            {profile.schoolName || 'SEKOLAH DASAR'}
          </h2>
          <p className="text-[11px] text-slate-600">
            {profile.address || 'Alamat sekolah belum diisi'}
            {profile.npsn ? ` • NPSN: ${profile.npsn}` : ''}
          </p>
          <p className="mt-1 text-xs font-bold uppercase text-slate-900 sm:text-sm">{docTitle}</p>
          <p className="text-[11px] font-medium text-slate-700">
            Tahun Ajaran {profile.academicYear || '-'} • Semester {profile.semester}
            {subtitle ? ` • ${subtitle}` : ''}
          </p>
        </div>
      </div>
    </div>
  );

  const renderSignature = (leftNote?: string) => (
    <div className="mt-5 flex items-end justify-between text-xs text-slate-800">
      <div className="max-w-md text-[10px] text-slate-500">
        {leftNote && <p>{leftNote}</p>}
        <p className="mt-0.5 italic">
          Dicetak melalui Penyusun Jadwal Ngaja v1.0 • Create by Yoyi Febra
        </p>
      </div>
      <div className="min-w-[210px] text-left">
        <p>
          {profile.approvalCity || '....................'}, {formatIndoDate(profile.approvalDate)}
        </p>
        <p className="font-semibold">Kepala Sekolah,</p>
        <div className="h-14" />
        <p className="font-bold underline">
          {profile.principalName || '(........................................)'}
        </p>
        <p>NIP. {profile.principalNip || '-'}</p>
      </div>
    </div>
  );

  const renderClassSheet = (cls: SchoolClass) => {
    const homeroom = teachers.find((t) => t.id === cls.homeroomTeacherId);
    return (
      <div
        key={cls.id}
        className="print-sheet print-page-break mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        {renderKopSurat(
          `JADWAL PELAJARAN ${cls.name.toUpperCase()}`,
          homeroom ? `Wali Kelas: ${homeroom.name}` : undefined
        )}

        <table className="print-table w-full border-collapse text-center text-[11px]">
          <thead>
            <tr className="bg-slate-800 text-white">
              <th className="w-20 border border-slate-700 px-2 py-2">Jam</th>
              <th className="w-24 border border-slate-700 px-2 py-2">Waktu</th>
              {timeConfig.activeDays.map((day) => (
                <th key={day} className="border border-slate-700 px-2 py-2">
                  {DAY_LABELS[day]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedSlots.map((row) => {
              const timeRange = slotTimes[row.id]?.rangeLabel ?? '';
              if (row.kind === 'break') {
                return (
                  <tr key={row.id} className="bg-amber-50">
                    <td className="border border-slate-300 px-2 py-1 font-semibold">{row.label}</td>
                    <td className="border border-slate-300 px-2 py-1 font-mono text-[10px]">
                      {timeRange}
                    </td>
                    <td
                      colSpan={timeConfig.activeDays.length}
                      className="border border-slate-300 px-2 py-1 font-semibold italic text-amber-900"
                    >
                      {row.label} ({row.durationMinutes} menit)
                    </td>
                  </tr>
                );
              }
              return (
                <tr key={row.id}>
                  <td className="border border-slate-300 bg-slate-50 px-2 py-2 font-semibold">
                    {row.label}
                  </td>
                  <td className="border border-slate-300 bg-slate-50 px-2 py-2 font-mono text-[10px]">
                    {timeRange}
                  </td>
                  {timeConfig.activeDays.map((day) => {
                    if (isClassDismissed(timeConfig, cls.id, day, row.id)) {
                      return (
                        <td
                          key={day}
                          className="border border-slate-300 bg-slate-100 px-2 py-2 text-[10px] italic text-slate-400"
                        >
                          Pulang
                        </td>
                      );
                    }
                    const fixed = getFixedOverride(timeConfig, cls.id, day, row.id);
                    if (fixed) {
                      return (
                        <td
                          key={day}
                          className="border border-slate-300 bg-sky-50 px-2 py-2 font-bold text-sky-900"
                        >
                          {fixed.label}
                        </td>
                      );
                    }
                    const entry = schedule[makeCellKey(cls.id, day, row.id)];
                    if (!entry) {
                      return (
                        <td key={day} className="border border-slate-300 px-2 py-2 text-slate-300">
                          -
                        </td>
                      );
                    }
                    const subj = subjectMap.get(entry.subjectId);
                    const tch = teacherMap.get(entry.teacherId);
                    return (
                      <td
                        key={day}
                        style={{ backgroundColor: `${tch?.color ?? '#3b82f6'}12` }}
                        className="border border-slate-300 px-2 py-1.5"
                      >
                        <div className="font-bold text-slate-900">{subj?.name ?? subj?.code}</div>
                        <div className="text-[10px] text-slate-600">{tch?.name}</div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>

        {renderSignature(`Fase ${cls.fase} • Durasi ${timeConfig.defaultJpDuration} menit/JP`)}
      </div>
    );
  };

  const renderTeacherSheet = (teacher: Teacher) => {
    let totalTeachingJp = 0;
    const findCellForTeacher = (day: (typeof timeConfig.activeDays)[number], slotId: string) => {
      for (const cls of classes) {
        const entry = schedule[makeCellKey(cls.id, day, slotId)];
        if (entry && entry.teacherId === teacher.id) {
          return { cls, entry };
        }
      }
      return null;
    };

    for (const entry of Object.values(schedule)) {
      if (entry.teacherId === teacher.id) totalTeachingJp++;
    }

    return (
      <div
        key={teacher.id}
        className="print-sheet print-page-break mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        {renderKopSurat(
          `JADWAL MENGAJAR GURU`,
          `${teacher.name} (${teacher.initials}) • ${
            teacher.role === 'specialist' ? 'Guru Mapel Keliling' : 'Guru Kelas'
          } • Total ${totalTeachingJp} JP/Minggu`
        )}

        <table className="print-table w-full border-collapse text-center text-[11px]">
          <thead>
            <tr className="bg-slate-800 text-white">
              <th className="w-20 border border-slate-700 px-2 py-2">Jam</th>
              <th className="w-24 border border-slate-700 px-2 py-2">Waktu</th>
              {timeConfig.activeDays.map((day) => (
                <th key={day} className="border border-slate-700 px-2 py-2">
                  {DAY_LABELS[day]}
                  {teacher.availability.blockedDays.includes(day) && (
                    <span className="ml-1 rounded bg-red-500 px-1 text-[9px]">LIBUR</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedSlots.map((row) => {
              const timeRange = slotTimes[row.id]?.rangeLabel ?? '';
              if (row.kind === 'break') {
                return (
                  <tr key={row.id} className="bg-amber-50">
                    <td className="border border-slate-300 px-2 py-1 font-semibold">{row.label}</td>
                    <td className="border border-slate-300 px-2 py-1 font-mono text-[10px]">
                      {timeRange}
                    </td>
                    <td
                      colSpan={timeConfig.activeDays.length}
                      className="border border-slate-300 px-2 py-1 font-semibold italic text-amber-900"
                    >
                      {row.label}
                    </td>
                  </tr>
                );
              }
              return (
                <tr key={row.id}>
                  <td className="border border-slate-300 bg-slate-50 px-2 py-2 font-semibold">
                    {row.label}
                  </td>
                  <td className="border border-slate-300 bg-slate-50 px-2 py-2 font-mono text-[10px]">
                    {timeRange}
                  </td>
                  {timeConfig.activeDays.map((day) => {
                    if (teacher.availability.blockedDays.includes(day)) {
                      return (
                        <td
                          key={day}
                          className="border border-slate-300 bg-red-50/70 px-2 py-2 text-[10px] font-semibold text-red-500"
                        >
                          Libur / Tidak Mengajar
                        </td>
                      );
                    }
                    if (teacher.availability.blockedSlots[day]?.includes(row.id)) {
                      return (
                        <td
                          key={day}
                          className="border border-slate-300 bg-orange-50/70 px-2 py-2 text-[10px] text-orange-600"
                        >
                          Tidak Tersedia
                        </td>
                      );
                    }
                    const found = findCellForTeacher(day, row.id);
                    if (!found) {
                      return (
                        <td key={day} className="border border-slate-300 px-2 py-2 text-slate-300">
                          Kosong
                        </td>
                      );
                    }
                    const subj = subjectMap.get(found.entry.subjectId);
                    return (
                      <td
                        key={day}
                        style={{ backgroundColor: `${teacher.color}18` }}
                        className="border border-slate-300 px-2 py-1.5"
                      >
                        <div className="font-bold text-slate-900">{found.cls.name}</div>
                        <div className="text-[10px] font-medium text-slate-700">
                          {subj?.name ?? subj?.code}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>

        {renderSignature(
          teacher.nip ? `NIP Guru: ${teacher.nip}` : `Inisial Guru: ${teacher.initials}`
        )}
      </div>
    );
  };

  const classesToRender =
    selectedClassId === 'ALL' ? classes : classes.filter((c) => c.id === selectedClassId);
  const teachersToRender =
    selectedTeacherId === 'ALL' ? teachers : teachers.filter((t) => t.id === selectedTeacherId);

  return (
    <div className="space-y-5">
      {/* Dynamic @page size & orientation for exact A4 / F4 printing */}
      <style>{`@media print { @page { size: ${pageSizeCss}; margin: 10mm; } }`}</style>

      {/* Print Controls Toolbar (hidden on print) */}
      <section className="no-print card-3d rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* 3 Mode Tampilan */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'master' as PrintViewMode, label: 'Master Grid (Semua Kelas)', icon: Grid3X3 },
              { id: 'class' as PrintViewMode, label: 'Jadwal per Kelas', icon: GraduationCap },
              { id: 'teacher' as PrintViewMode, label: 'Jadwal per Guru', icon: UserCheck },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold ${
                    viewMode === m.id ? 'btn-3d-blue' : 'btn-3d-white text-slate-700'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Paper Size Toggle + Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-2xl border border-white/90 bg-slate-100/80 p-1 text-xs shadow-inner">
              <FileText className="mx-1.5 h-3.5 w-3.5 text-slate-500" />
              {(['A4', 'F4'] as PaperSize[]).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setPaperSize(size)}
                  className={`rounded-xl px-2.5 py-1 font-bold transition ${
                    paperSize === size
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {size === 'F4' ? 'F4 / Folio' : 'A4'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="btn-3d-blue inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold"
            >
              <Printer className="h-4 w-4" />
              Cetak / Simpan PDF ({paperSize} {orientation === 'landscape' ? 'Landscape' : 'Portrait'})
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exportingExcel}
              className="btn-3d-emerald inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold disabled:opacity-50"
            >
              {exportingExcel ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" />
              )}
              Ekspor Excel (.xlsx)
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className="btn-3d-white inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold text-slate-700"
            >
              <Download className="h-3.5 w-3.5" /> Backup JSON
            </button>
          </div>
        </div>

        {/* Sub-filter for Per Kelas / Per Guru */}
        {viewMode === 'class' && classes.length > 0 && (
          <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs">
            <span className="font-bold text-slate-600">Pilih Kelas:</span>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value="ALL">Semua Kelas ({classes.length} halaman terpisah saat cetak)</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {viewMode === 'teacher' && teachers.length > 0 && (
          <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs">
            <span className="font-bold text-slate-600">Pilih Guru:</span>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value="ALL">Semua Guru ({teachers.length} halaman terpisah saat cetak)</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.initials}] {t.name} ({t.role === 'specialist' ? 'Keliling' : 'Guru Kelas'})
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {/* PRINTABLE PREVIEW AREA */}
      {viewMode === 'master' && (
        <div className="print-sheet overflow-x-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          {renderKopSurat('JADWAL PELAJARAN INDUK (MASTER GRID)')}

          {classes.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">Belum ada data jadwal.</p>
          ) : (
            <>
              <table className="print-table w-full min-w-[720px] border-collapse text-center text-[10px]">
                <thead>
                  <tr className="bg-slate-800 text-white">
                    <th className="w-16 border border-slate-700 px-1.5 py-2">Hari</th>
                    <th className="w-16 border border-slate-700 px-1.5 py-2">Jam</th>
                    <th className="w-20 border border-slate-700 px-1.5 py-2">Waktu</th>
                    {classes.map((cls) => (
                      <th key={cls.id} className="border border-slate-700 px-1.5 py-2">
                        {cls.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timeConfig.activeDays.map((day) =>
                    sortedSlots.map((row, idx) => {
                      const timeRange = slotTimes[row.id]?.rangeLabel ?? '';
                      const isBreak = row.kind === 'break';
                      return (
                        <tr key={`${day}-${row.id}`} className={isBreak ? 'bg-amber-50' : ''}>
                          {idx === 0 && (
                            <td
                              rowSpan={sortedSlots.length}
                              className="border border-slate-300 bg-slate-50 px-1.5 py-1 font-bold uppercase text-slate-800"
                            >
                              {DAY_LABELS[day]}
                            </td>
                          )}
                          <td className="border border-slate-300 px-1.5 py-1 font-semibold">
                            {row.label}
                          </td>
                          <td className="border border-slate-300 px-1.5 py-1 font-mono text-[9px]">
                            {timeRange}
                          </td>
                          {isBreak ? (
                            <td
                              colSpan={classes.length}
                              className="border border-slate-300 px-2 py-0.5 font-semibold italic text-amber-900"
                            >
                              {row.label} ({row.durationMinutes} menit)
                            </td>
                          ) : (
                            classes.map((cls) => {
                              if (isClassDismissed(timeConfig, cls.id, day, row.id)) {
                                return (
                                  <td
                                    key={cls.id}
                                    className="border border-slate-300 bg-slate-100 px-1 py-1 text-[9px] italic text-slate-400"
                                  >
                                    Pulang
                                  </td>
                                );
                              }
                              const fixed = getFixedOverride(timeConfig, cls.id, day, row.id);
                              if (fixed) {
                                return (
                                  <td
                                    key={cls.id}
                                    className="border border-slate-300 bg-sky-50 px-1 py-1 text-[9px] font-bold text-sky-900"
                                  >
                                    {fixed.label}
                                  </td>
                                );
                              }
                              const entry = schedule[makeCellKey(cls.id, day, row.id)];
                              if (!entry) {
                                return (
                                  <td key={cls.id} className="border border-slate-300 px-1 py-1 text-slate-300">
                                    -
                                  </td>
                                );
                              }
                              const subj = subjectMap.get(entry.subjectId);
                              const tch = teacherMap.get(entry.teacherId);
                              return (
                                <td
                                  key={cls.id}
                                  style={{ backgroundColor: `${tch?.color ?? '#3b82f6'}16` }}
                                  className="border border-slate-300 px-1 py-1"
                                >
                                  <div className="font-bold text-slate-900">{subj?.code}</div>
                                  <div className="text-[9px] font-semibold text-slate-600">
                                    ({tch?.initials})
                                  </div>
                                </td>
                              );
                            })
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>

              {/* Legend Kode Guru */}
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <p className="mb-1.5 text-[10px] font-bold uppercase text-slate-700">
                  Keterangan Kode Inisial Guru:
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] sm:grid-cols-3 md:grid-cols-5">
                  {teachers.map((t) => (
                    <div key={t.id} className="flex items-center gap-1.5">
                      <span
                        style={{ backgroundColor: t.color }}
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs"
                      />
                      <span className="font-bold text-slate-900">{t.initials}</span>
                      <span className="truncate text-slate-600">= {t.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {renderSignature(
                `Format cetak: ${paperSize} Landscape • ${timeConfig.daySystem} Hari Kerja • ${timeConfig.defaultJpDuration} menit/JP`
              )}
            </>
          )}
        </div>
      )}

      {viewMode === 'class' && (
        <div>
          {classesToRender.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
              Belum ada kelas untuk ditampilkan.
            </div>
          ) : (
            classesToRender.map((cls) => renderClassSheet(cls))
          )}
        </div>
      )}

      {viewMode === 'teacher' && (
        <div>
          {teachersToRender.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
              Belum ada guru untuk ditampilkan.
            </div>
          ) : (
            teachersToRender.map((t) => renderTeacherSheet(t))
          )}
        </div>
      )}

      {/* Back Button */}
      <div className="no-print flex justify-start pt-2">
        <button
          type="button"
          onClick={onPrev}
          className="btn-3d-white inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold text-slate-700"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Papan Jadwal
        </button>
      </div>
    </div>
  );
};
