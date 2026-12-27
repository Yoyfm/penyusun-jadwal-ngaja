import React, { useRef } from 'react';
import {
  Download,
  Upload,
  Undo2,
  Redo2,
  Sparkles,
  Clock,
  AlertCircle,
  Zap,
  Trash2,
} from 'lucide-react';
import { Icon3DLogo } from './Icons3D';

interface HeaderProps {
  schoolName: string;
  lastSavedAt: string;
  saveError: string | null;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onLoadDemo: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetBlank: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  schoolName,
  lastSavedAt,
  saveError,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onLoadDemo,
  onExportJson,
  onImportJson,
  onResetBlank,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJson(file);
      e.target.value = '';
    }
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-white/80 bg-white/65 shadow-[0_6px_24px_-12px_rgba(30,64,124,0.14)] backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 py-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Brand */}
          <div className="flex items-center gap-3.5">
            <div className="shrink-0">
              <Icon3DLogo className="h-12 w-12" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                  Penyusun Jadwal Ngaja
                </h1>
                <span className="badge-3d-blue rounded-full px-3 py-0.5 text-[11px] font-bold tracking-wide">
                  Anti-Bentrok v1.0
                </span>
                <span className="rounded-full border border-blue-200/80 bg-white/85 px-2.5 py-0.5 text-[11px] font-bold text-blue-800 shadow-xs">
                  Create by Yoyi Febra
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500">
                <span className="font-semibold text-slate-700">
                  {schoolName || 'Belum ada nama sekolah'}
                </span>
                <span className="text-slate-300">•</span>
                {saveError ? (
                  <span className="inline-flex items-center gap-1 text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" /> {saveError}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Clock className="h-3.5 w-3.5 text-blue-500" /> Tersimpan otomatis ({lastSavedAt})
                  </span>
                )}
                <span className="hidden items-center gap-1 text-slate-500 sm:inline-flex">
                  <span className="text-slate-300">•</span>
                  <Zap className="h-3.5 w-3.5 text-amber-500" /> 100% Client-Side
                </span>
              </div>
            </div>
          </div>

          {/* 3D Tactile Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              className="btn-3d-white inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
              className="btn-3d-white inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Redo2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onLoadDemo}
              className="btn-3d-coral inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold tracking-wide"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Muat Demo 6 Kelas SD
            </button>

            <button
              type="button"
              onClick={onExportJson}
              title="Ekspor file proyek (.json)"
              className="btn-3d-white inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-700"
            >
              <Download className="h-3.5 w-3.5 text-slate-600" />
              <span>Backup JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Impor file proyek (.json)"
              className="btn-3d-white inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-700"
            >
              <Upload className="h-3.5 w-3.5 text-slate-600" />
              <span>Impor JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    'Mulai proyek baru yang kosong? Pastikan sudah Backup JSON jika data saat ini masih diperlukan.'
                  )
                ) {
                  onResetBlank();
                }
              }}
              title="Mulai proyek kosong baru"
              className="btn-3d-white inline-flex h-9 w-9 items-center justify-center rounded-xl text-rose-500 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
