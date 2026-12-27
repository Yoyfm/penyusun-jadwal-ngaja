import React from 'react';
import { Sparkles, ShieldCheck, Layers, Printer, X } from 'lucide-react';
import { Icon3DLogo } from './Icons3D';

interface OnboardingBannerProps {
  onLoadDemo: () => void;
  onDismiss: () => void;
}

export const OnboardingBanner: React.FC<OnboardingBannerProps> = ({ onLoadDemo, onDismiss }) => {
  return (
    <section className="no-print relative overflow-hidden rounded-3xl border border-white/60 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 text-white shadow-[0_20px_40px_-15px_rgba(37,99,235,0.45)]">
      {/* Ambient soft glossy glow blobs */}
      <div className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-sky-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-orange-300/20 blur-3xl" />

      <button
        type="button"
        onClick={onDismiss}
        title="Tutup panduan awal"
        className="absolute top-3.5 right-3.5 rounded-xl bg-white/10 p-1.5 text-blue-100 backdrop-blur transition hover:bg-white/20 hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" /> 100% Client-Side • Tanpa Login • Siap Offline
            </span>
            <span className="rounded-full border border-amber-300/40 bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-100">
              Create by Yoyi Febra
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Icon3DLogo className="hidden h-12 w-12 shrink-0 sm:block" />
            <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Penyusun Jadwal Ngaja — Susun Jadwal Anti-Bentrok dalam Hitungan Detik
            </h2>
          </div>

          <p className="max-w-2xl text-xs leading-relaxed text-blue-100 sm:text-sm">
            Dirancang khusus untuk kebutuhan SD Indonesia: mendukung{' '}
            <strong>Jam Pulang Bertingkat</strong> (Kelas 1–2 pulang lebih awal),{' '}
            <strong>Preset Kurikulum Merdeka</strong>, <strong>Blok JP Berurutan</strong> (PJOK 3 JP),
            aturan <strong>Hari/Jam Libur Guru</strong>, serta{' '}
            <strong>Auto-Generate 2 Lapis</strong> (Guru Keliling dulu, lalu Guru Kelas).
          </p>

          <div className="grid grid-cols-1 gap-2.5 pt-1 text-xs sm:grid-cols-3">
            <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
              <span className="font-semibold">Anti-Bentrok &amp; Validasi Kapasitas</span>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
              <Layers className="h-4 w-4 shrink-0 text-amber-300" />
              <span className="font-semibold">Hybrid Auto-Generate + Drag &amp; Swap</span>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
              <Printer className="h-4 w-4 shrink-0 text-sky-300" />
              <span className="font-semibold">Cetak A4/F4 + Ekspor Excel Rapi</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-stretch justify-center gap-2.5 lg:col-span-4">
          <button
            type="button"
            onClick={onLoadDemo}
            className="btn-3d-coral inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm font-extrabold"
          >
            <Sparkles className="h-4 w-4" />
            Muat Data Contoh (Demo 6 Kelas SD)
          </button>
          <p className="text-center text-[11px] text-blue-100/90">
            Langsung berisi 6 kelas, 10 guru (termasuk guru PAI libur Selasa &amp; Kamis, PJOK blok 3 JP,
            jam pulang Kelas 1–2 lebih awal).
          </p>
        </div>
      </div>
    </section>
  );
};
