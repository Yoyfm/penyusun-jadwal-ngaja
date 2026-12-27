import React, { useState } from 'react';
import {
  Building2,
  Clock,
  Plus,
  Trash2,
  Upload,
  ImageOff,
  Coffee,
  Flag,
  LogOut,
  ArrowRight,
  Sparkles,
  Check,
} from 'lucide-react';
import type {
  DayKey,
  DaySystem,
  FixedActivityType,
  ScheduleProject,
  SlotRow,
} from '../types/schedule';
import { ALL_DAYS, DAY_LABELS } from '../data/presets';
import { computeSlotTimes, getLessonSlotRows, getSortedSlotRows } from '../engine/timeUtils';

interface Step1Props {
  project: ScheduleProject;
  onUpdate: (updater: (prev: ScheduleProject) => ScheduleProject) => void;
  onNext: () => void;
}

const FIXED_TYPE_LABELS: Record<FixedActivityType, string> = {
  ceremony: 'Upacara',
  habit: 'Pembiasaan / Sholat / Senam',
  p5: 'Kokurikuler (P5)',
  break: 'Istirahat Khusus',
  other: 'Lainnya',
};

export const Step1ProfileTime: React.FC<Step1Props> = ({ project, onUpdate, onNext }) => {
  const { profile, timeConfig, classes } = project;
  const sortedSlots = getSortedSlotRows(timeConfig);
  const lessonSlots = getLessonSlotRows(timeConfig);
  const slotTimes = computeSlotTimes(timeConfig);

  // Form state for adding a fixed override
  const [newFixedDay, setNewFixedDay] = useState<DayKey>('senin');
  const [newFixedSlotId, setNewFixedSlotId] = useState<string>(lessonSlots[0]?.id ?? 'slot-1');
  const [newFixedLabel, setNewFixedLabel] = useState<string>('Pembiasaan / Sholat Dhuha');
  const [newFixedType, setNewFixedType] = useState<FixedActivityType>('habit');

  // Selected day for tiered dismissal matrix
  const [dismissDay, setDismissDay] = useState<DayKey>(timeConfig.activeDays[0] ?? 'senin');

  const handleProfileChange = (field: keyof typeof profile, value: string) => {
    onUpdate((prev) => ({
      ...prev,
      profile: { ...prev.profile, [field]: value },
    }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Resize logo to max 160px to keep LocalStorage small
        const maxDim = 160;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/png');
          onUpdate((prev) => ({
            ...prev,
            profile: { ...prev.profile, logoDataUrl: dataUrl },
          }));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDaySystemChange = (daySystem: DaySystem) => {
    const activeDays: DayKey[] =
      daySystem === 5
        ? ['senin', 'selasa', 'rabu', 'kamis', 'jumat']
        : ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
    onUpdate((prev) => ({
      ...prev,
      timeConfig: { ...prev.timeConfig, daySystem, activeDays },
    }));
    if (!activeDays.includes(dismissDay)) {
      setDismissDay('senin');
    }
  };

  const handleDefaultJpDurationChange = (minutes: number) => {
    const safeMin = Math.max(15, Math.min(90, minutes || 35));
    onUpdate((prev) => ({
      ...prev,
      timeConfig: {
        ...prev.timeConfig,
        defaultJpDuration: safeMin,
        slotRows: prev.timeConfig.slotRows.map((row) =>
          row.kind === 'lesson' ? { ...row, durationMinutes: safeMin } : row
        ),
      },
    }));
  };

  const handleAddSlotRow = (kind: 'lesson' | 'break') => {
    onUpdate((prev) => {
      const rows = getSortedSlotRows(prev.timeConfig);
      const nextOrder = rows.length + 1;
      const lessonCount = rows.filter((r) => r.kind === 'lesson').length;
      const breakCount = rows.filter((r) => r.kind === 'break').length;
      const newRow: SlotRow =
        kind === 'lesson'
          ? {
              id: `slot-${Date.now()}`,
              order: nextOrder,
              label: `Jam ke-${lessonCount + 1}`,
              kind: 'lesson',
              durationMinutes: prev.timeConfig.defaultJpDuration,
              jpNumber: lessonCount + 1,
            }
          : {
              id: `break-${Date.now()}`,
              order: nextOrder,
              label: `Istirahat ${breakCount + 1}`,
              kind: 'break',
              durationMinutes: 15,
            };
      return {
        ...prev,
        timeConfig: {
          ...prev.timeConfig,
          slotRows: [...rows, newRow],
        },
      };
    });
  };

  const handleUpdateSlotRow = (slotId: string, patch: Partial<SlotRow>) => {
    onUpdate((prev) => ({
      ...prev,
      timeConfig: {
        ...prev.timeConfig,
        slotRows: prev.timeConfig.slotRows.map((r) => (r.id === slotId ? { ...r, ...patch } : r)),
      },
    }));
  };

  const handleDeleteSlotRow = (slotId: string) => {
    onUpdate((prev) => {
      const filtered = getSortedSlotRows(prev.timeConfig)
        .filter((r) => r.id !== slotId)
        .map((r, idx) => ({ ...r, order: idx + 1 }));
      return {
        ...prev,
        timeConfig: {
          ...prev.timeConfig,
          slotRows: filtered,
          fixedOverrides: prev.timeConfig.fixedOverrides.filter((f) => f.slotId !== slotId),
        },
      };
    });
  };

  const handleAddFixedOverride = () => {
    if (!newFixedLabel.trim() || !newFixedSlotId) return;
    onUpdate((prev) => {
      const filtered = prev.timeConfig.fixedOverrides.filter(
        (f) => !(f.day === newFixedDay && f.slotId === newFixedSlotId)
      );
      return {
        ...prev,
        timeConfig: {
          ...prev.timeConfig,
          fixedOverrides: [
            ...filtered,
            {
              day: newFixedDay,
              slotId: newFixedSlotId,
              label: newFixedLabel.trim(),
              type: newFixedType,
            },
          ],
        },
      };
    });
  };

  const handleRemoveFixedOverride = (day: DayKey, slotId: string) => {
    onUpdate((prev) => ({
      ...prev,
      timeConfig: {
        ...prev.timeConfig,
        fixedOverrides: prev.timeConfig.fixedOverrides.filter(
          (f) => !(f.day === day && f.slotId === slotId)
        ),
      },
    }));
  };

  const toggleClassDismissedSlot = (classId: string, day: DayKey, slotId: string) => {
    onUpdate((prev) => {
      const prevClassMap = prev.timeConfig.classDismissedSlots[classId] ?? {};
      const prevList = prevClassMap[day] ?? [];
      const exists = prevList.includes(slotId);
      const nextList = exists ? prevList.filter((id) => id !== slotId) : [...prevList, slotId];
      return {
        ...prev,
        timeConfig: {
          ...prev.timeConfig,
          classDismissedSlots: {
            ...prev.timeConfig.classDismissedSlots,
            [classId]: {
              ...prevClassMap,
              [day]: nextList,
            },
          },
        },
      };
    });
  };

  const applyTieredDismissalPreset = () => {
    if (classes.length === 0) return;
    const lastTwoIds = lessonSlots.slice(-2).map((s) => s.id);
    const lastThreeIds = lessonSlots.slice(-3).map((s) => s.id);

    onUpdate((prev) => {
      const nextMap: typeof prev.timeConfig.classDismissedSlots = {
        ...prev.timeConfig.classDismissedSlots,
      };
      for (const cls of prev.classes) {
        const dayMap: Partial<Record<DayKey, string[]>> = {};
        for (const d of prev.timeConfig.activeDays) {
          if (d === 'jumat' || d === 'sabtu') {
            dayMap[d] = lastThreeIds;
          } else if (cls.gradeLevel <= 2) {
            dayMap[d] = lastTwoIds;
          } else {
            dayMap[d] = [];
          }
        }
        nextMap[cls.id] = dayMap;
      }
      return {
        ...prev,
        timeConfig: {
          ...prev.timeConfig,
          classDismissedSlots: nextMap,
        },
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Profil Sekolah */}
      <section className="card-3d rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-3 border-b border-slate-200/70 pb-3.5">
          <div className="badge-3d-blue flex h-9 w-9 items-center justify-center rounded-xl text-white">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Identitas Sekolah & Pengesahan Cetak</h2>
            <p className="text-xs text-slate-500">
              Data ini otomatis tampil di kop jadwal cetak (A4/F4) dan file Excel.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Logo Upload */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 md:col-span-3">
            {profile.logoDataUrl ? (
              <div className="flex flex-col items-center gap-2">
                <img
                  src={profile.logoDataUrl}
                  alt="Logo Sekolah"
                  className="h-20 w-20 rounded-lg object-contain"
                />
                <button
                  type="button"
                  onClick={() => handleProfileChange('logoDataUrl', '')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                >
                  <ImageOff className="h-3.5 w-3.5" /> Hapus Logo
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center gap-2 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-400 shadow-xs">
                  <Upload className="h-5 w-5" />
                </div>
                <span className="text-xs font-semibold text-slate-700">Unggah Logo Sekolah</span>
                <span className="text-[11px] text-slate-400">Opsional (PNG/JPG)</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            )}
          </div>

          {/* Fields */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-9">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Sekolah</label>
              <input
                type="text"
                value={profile.schoolName}
                onChange={(e) => handleProfileChange('schoolName', e.target.value)}
                placeholder="Contoh: SD Negeri Nusantara 01"
                className="input-3d w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">NPSN</label>
              <input
                type="text"
                value={profile.npsn}
                onChange={(e) => handleProfileChange('npsn', e.target.value)}
                placeholder="Contoh: 20109988"
                className="input-3d w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tahun Ajaran</label>
                <input
                  type="text"
                  value={profile.academicYear}
                  onChange={(e) => handleProfileChange('academicYear', e.target.value)}
                  placeholder="2026/2027"
                  className="input-3d w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Semester</label>
                <select
                  value={profile.semester}
                  onChange={(e) => handleProfileChange('semester', e.target.value)}
                  className="input-3d w-full rounded-xl px-3.5 py-2.5 text-sm"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Alamat Sekolah</label>
              <input
                type="text"
                value={profile.address}
                onChange={(e) => handleProfileChange('address', e.target.value)}
                placeholder="Jl. Pendidikan No. 17, Kecamatan, Kabupaten/Kota"
                className="input-3d w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Kepala Sekolah</label>
              <input
                type="text"
                value={profile.principalName}
                onChange={(e) => handleProfileChange('principalName', e.target.value)}
                placeholder="Drs. H. Suryadi, M.Pd"
                className="input-3d w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">NIP Kepala Sekolah</label>
              <input
                type="text"
                value={profile.principalNip}
                onChange={(e) => handleProfileChange('principalNip', e.target.value)}
                placeholder="19690510 199403 1 009"
                className="input-3d w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Kota Pengesahan</label>
              <input
                type="text"
                value={profile.approvalCity}
                onChange={(e) => handleProfileChange('approvalCity', e.target.value)}
                placeholder="Contoh: Bandung"
                className="input-3d w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tanggal Pengesahan</label>
              <input
                type="date"
                value={profile.approvalDate}
                onChange={(e) => handleProfileChange('approvalDate', e.target.value)}
                className="input-3d w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Pengaturan Hari & Slot Jam */}
      <section className="card-3d rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="btn-3d-emerald flex h-9 w-9 items-center justify-center rounded-xl text-white">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Pengaturan Hari, Durasi JP & Struktur Bel</h2>
              <p className="text-xs text-slate-500">
                Fleksibel untuk SD (35 menit) maupun jenjang lain (40/45 menit).
              </p>
            </div>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Sistem Hari Sekolah</label>
            <div className="grid grid-cols-2 gap-2">
              {([5, 6] as DaySystem[]).map((sys) => (
                <button
                  key={sys}
                  type="button"
                  onClick={() => handleDaySystemChange(sys)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold ${
                    timeConfig.daySystem === sys ? 'btn-3d-blue' : 'btn-3d-white text-slate-700'
                  }`}
                >
                  {sys} Hari ({sys === 5 ? 'Sen–Jum' : 'Sen–Sab'})
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Jam Masuk Pertama</label>
            <input
              type="time"
              value={timeConfig.startTime}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  timeConfig: { ...prev.timeConfig, startTime: e.target.value || '07:00' },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Durasi Default per JP (Menit)
            </label>
            <input
              type="number"
              min={15}
              max={90}
              value={timeConfig.defaultJpDuration}
              onChange={(e) => handleDefaultJpDurationChange(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none"
            />
          </div>
        </div>

        {/* Toggle Allow Block Across Break */}
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <div>
            <p className="text-xs font-bold text-slate-800">
              Aturan Blok JP Saat Bertemu Istirahat
            </p>
            <p className="text-[11px] text-slate-500">
              Jika mati (rekomendasi), Blok 3 JP (mis. PJOK) wajib murni berurutan tanpa terpotong istirahat.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={timeConfig.allowBlockAcrossBreak}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  timeConfig: {
                    ...prev.timeConfig,
                    allowBlockAcrossBreak: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Izinkan blok melewati istirahat
          </label>
        </div>

        {/* Slot Rows Table */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Susunan Slot Jam & Istirahat ({lessonSlots.length} JP/hari maks)
              </h3>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddSlotRow('lesson')}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  <Plus className="h-3.5 w-3.5" /> + Jam Pelajaran
                </button>
                <button
                  type="button"
                  onClick={() => handleAddSlotRow('break')}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                >
                  <Coffee className="h-3.5 w-3.5" /> + Istirahat
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Slot</th>
                    <th className="px-3 py-2 font-semibold">Waktu</th>
                    <th className="px-3 py-2 font-semibold">Durasi</th>
                    <th className="px-2 py-2 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedSlots.map((row) => (
                    <tr
                      key={row.id}
                      className={row.kind === 'break' ? 'bg-amber-50/60' : 'bg-white'}
                    >
                      <td className="px-3 py-1.5">
                        <input
                          type="text"
                          value={row.label}
                          onChange={(e) => handleUpdateSlotRow(row.id, { label: e.target.value })}
                          className="w-full rounded border border-transparent bg-transparent px-1.5 py-0.5 font-medium text-slate-800 hover:border-slate-200 focus:border-blue-400 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-1.5 font-mono text-[11px] text-slate-500">
                        {slotTimes[row.id]?.rangeLabel}
                      </td>
                      <td className="px-3 py-1.5">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={5}
                            max={90}
                            value={row.durationMinutes}
                            onChange={(e) =>
                              handleUpdateSlotRow(row.id, {
                                durationMinutes: Math.max(5, Number(e.target.value) || 15),
                              })
                            }
                            className="w-14 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-center text-xs"
                          />
                          <span className="text-[11px] text-slate-400">mnt</span>
                        </div>
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteSlotRow(row.id)}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Hapus baris"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Fixed Non-Teaching Overrides */}
          <div>
            <div className="mb-2 flex items-center gap-1.5">
              <Flag className="h-3.5 w-3.5 text-sky-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Slot Tetap Non-Pelajaran (Upacara, Pembiasaan, P5)
              </h3>
            </div>

            <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newFixedDay}
                  onChange={(e) => setNewFixedDay(e.target.value as DayKey)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  {timeConfig.activeDays.map((d) => (
                    <option key={d} value={d}>
                      {DAY_LABELS[d]}
                    </option>
                  ))}
                </select>
                <select
                  value={newFixedSlotId}
                  onChange={(e) => setNewFixedSlotId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  {lessonSlots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} ({slotTimes[s.id]?.rangeLabel})
                    </option>
                  ))}
                </select>
                <select
                  value={newFixedType}
                  onChange={(e) => setNewFixedType(e.target.value as FixedActivityType)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  {(Object.keys(FIXED_TYPE_LABELS) as FixedActivityType[]).map((t) => (
                    <option key={t} value={t}>
                      {FIXED_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newFixedLabel}
                  onChange={(e) => setNewFixedLabel(e.target.value)}
                  placeholder="Nama kegiatan..."
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={handleAddFixedOverride}
                className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Slot Tetap
              </button>
            </div>

            <div className="space-y-1.5">
              {timeConfig.fixedOverrides.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                  Belum ada slot kegiatan tetap.
                </p>
              ) : (
                timeConfig.fixedOverrides.map((ov) => {
                  const row = sortedSlots.find((r) => r.id === ov.slotId);
                  return (
                    <div
                      key={`${ov.day}-${ov.slotId}`}
                      className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-sky-900">{ov.label}</span>
                        <p className="text-[11px] text-sky-700">
                          {DAY_LABELS[ov.day]} • {row?.label ?? ov.slotId} (
                          {slotTimes[ov.slotId]?.rangeLabel})
                          {ov.classIds && ov.classIds.length > 0
                            ? ` • Khusus ${ov.classIds.length} kelas`
                            : ' • Semua kelas'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFixedOverride(ov.day, ov.slotId)}
                        className="rounded p-1 text-sky-600 hover:bg-sky-100 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Jam Pulang Bertingkat per Kelas & Hari */}
      <section className="card-3d rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-violet-400 to-violet-600 text-white shadow-md">
              <LogOut className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Jam Pulang Bertingkat (Hari × Kelas)
              </h2>
              <p className="text-xs text-slate-500">
                Tandai slot <strong>"Sudah Pulang"</strong> (misal Kelas 1–2 pulang lebih awal atau
                hari Jumat lebih pendek) agar tidak terisi pelajaran.
              </p>
            </div>
          </div>
          {classes.length > 0 && (
            <button
              type="button"
              onClick={applyTieredDismissalPreset}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-100"
            >
              <Sparkles className="h-3.5 w-3.5" /> Terapkan Pola SD (Kls 1–2 & Jumat Pulang Awal)
            </button>
          )}
        </div>

        {classes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
            Belum ada data rombel/kelas. Silakan muat <strong>Demo 6 Kelas SD</strong> di atas atau
            tambah kelas pada <strong>Langkah 2</strong> terlebih dahulu, lalu kembali ke sini untuk
            mengatur jam pulang bertingkat.
          </div>
        ) : (
          <div>
            {/* Day Tabs */}
            <div className="mb-3 flex flex-wrap gap-1.5">
              {ALL_DAYS.filter((d) => timeConfig.activeDays.includes(d.key)).map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setDismissDay(d.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    dismissDay === d.key
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-center text-xs">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-3 py-2 text-left font-bold">Kelas / Rombel</th>
                    {lessonSlots.map((slot) => (
                      <th key={slot.id} className="px-2 py-2 font-semibold">
                        <div>{slot.label}</div>
                        <div className="font-mono text-[10px] font-normal text-slate-400">
                          {slotTimes[slot.id]?.startTime}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classes.map((cls) => {
                    const dismissed = timeConfig.classDismissedSlots[cls.id]?.[dismissDay] ?? [];
                    return (
                      <tr key={cls.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 text-left font-bold text-slate-800">
                          {cls.name}
                          <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                            Fase {cls.fase}
                          </span>
                        </td>
                        {lessonSlots.map((slot) => {
                          const isOff = dismissed.includes(slot.id);
                          return (
                            <td key={slot.id} className="px-1.5 py-1.5">
                              <button
                                type="button"
                                onClick={() => toggleClassDismissedSlot(cls.id, dismissDay, slot.id)}
                                className={`inline-flex w-full min-w-[66px] items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                                  isOff
                                    ? 'border-slate-300 bg-slate-200/80 text-slate-600'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                {isOff ? (
                                  <>
                                    <LogOut className="h-3 w-3" /> Pulang
                                  </>
                                ) : (
                                  <>
                                    <Check className="h-3 w-3" /> Aktif
                                  </>
                                )}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="btn-3d-blue inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold"
        >
          Lanjut ke Kelas, Mapel &amp; Guru <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
