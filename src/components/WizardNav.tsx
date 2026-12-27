import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Icon3DBoard, Icon3DPrinter, Icon3DSchool, Icon3DTeacher } from './Icons3D';

export type WizardStep = 1 | 2 | 3 | 4;

interface WizardNavProps {
  currentStep: WizardStep;
  onSelectStep: (step: WizardStep) => void;
  capacityErrorCount: number;
  conflictCount: number;
}

const STEPS: {
  id: WizardStep;
  title: string;
  subtitle: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 1,
    title: '1. Profil & Waktu',
    subtitle: 'Kop sekolah, jam & pulang bertingkat',
    Icon: Icon3DSchool,
  },
  {
    id: 2,
    title: '2. Kelas, Mapel & Guru',
    subtitle: 'Kurikulum Merdeka, blok JP & libur guru',
    Icon: Icon3DTeacher,
  },
  {
    id: 3,
    title: '3. Papan Jadwal',
    subtitle: 'Auto-Generate 2 lapis & anti-bentrok',
    Icon: Icon3DBoard,
  },
  {
    id: 4,
    title: '4. Pratinjau & Cetak',
    subtitle: 'Master Grid, A4/F4 & Ekspor Excel',
    Icon: Icon3DPrinter,
  },
];

export const WizardNav: React.FC<WizardNavProps> = ({
  currentStep,
  onSelectStep,
  capacityErrorCount,
  conflictCount,
}) => {
  return (
    <nav className="no-print border-b border-white/70 bg-white/35 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-4">
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {STEPS.map((step) => {
            const StepIcon = step.Icon;
            const active = currentStep === step.id;
            const showCapBadge = step.id === 2 && capacityErrorCount > 0;
            const showConfBadge = step.id === 3 && conflictCount > 0;

            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => onSelectStep(step.id)}
                  className={`group flex w-full items-center gap-3.5 rounded-2xl px-4 py-3 text-left ${
                    active ? 'card-3d-active' : 'card-3d-interactive'
                  }`}
                >
                  <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <StepIcon className="h-12 w-12" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate text-sm font-extrabold sm:text-[15px] ${
                          active ? 'text-slate-900' : 'text-slate-800'
                        }`}
                      >
                        {step.title}
                      </span>
                      {showCapBadge && (
                        <span
                          title={`${capacityErrorCount} masalah kapasitas JP`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm"
                        >
                          <AlertTriangle className="h-3 w-3" /> {capacityErrorCount}
                        </span>
                      )}
                      {showConfBadge && (
                        <span
                          title={`${conflictCount} konflik jadwal`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm"
                        >
                          <AlertTriangle className="h-3 w-3" /> {conflictCount}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-slate-500">
                      {step.subtitle}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
};
