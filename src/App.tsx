import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { Header } from './components/Header';
import { WizardNav, type WizardStep } from './components/WizardNav';
import { OnboardingBanner } from './components/OnboardingBanner';
import { Step1ProfileTime } from './components/Step1ProfileTime';
import { Step2ClassesTeachers } from './components/Step2ClassesTeachers';
import { Step3ScheduleBoard } from './components/Step3ScheduleBoard';
import { Step4PreviewPrint } from './components/Step4PreviewPrint';
import { useScheduleStore } from './hooks/useScheduleStore';
import { analyzeCapacity } from './engine/capacity';
import { detectAllConflicts } from './engine/validator';
import { exportProjectJson, parseImportedProjectFile } from './utils/storage';

export function App() {
  const {
    project,
    isFirstVisit,
    setIsFirstVisit,
    commitUpdate,
    undo,
    redo,
    canUndo,
    canRedo,
    lastSavedAt,
    saveError,
    loadDemo,
    resetToBlank,
    replaceProject,
  } = useScheduleStore();

  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    isFirstVisit || project.classes.length === 0
  );
  const [globalNotice, setGlobalNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Compute live capacity report & conflict diagnostics via pure engine
  const capacityReport = useMemo(() => analyzeCapacity(project), [project]);
  const conflicts = useMemo(() => detectAllConflicts(project), [project]);
  const capacityErrorCount = useMemo(
    () => capacityReport.issues.filter((i) => i.severity === 'error').length,
    [capacityReport]
  );

  // Keyboard shortcuts: Ctrl+Z (Undo) & Ctrl+Y / Ctrl+Shift+Z (Redo)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (isInput) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  const handleLoadDemo = () => {
    loadDemo();
    setShowOnboarding(false);
    setCurrentStep(3);
    setGlobalNotice({
      type: 'success',
      text: 'Data Contoh (Demo 6 Kelas SD) berhasil dimuat! Langsung klik "Lapis 1: Auto-Generate Guru Keliling" lalu "Lapis 2: Auto-Fill Guru Kelas".',
    });
  };

  const handleImportJson = async (file: File) => {
    try {
      const imported = await parseImportedProjectFile(file);
      replaceProject(imported);
      setShowOnboarding(false);
      setGlobalNotice({
        type: 'success',
        text: `Proyek "${imported.profile.schoolName || file.name}" berhasil diimpor.`,
      });
    } catch (err) {
      setGlobalNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membaca file JSON.',
      });
    }
  };

  const handleExportJson = () => {
    exportProjectJson(project);
    setGlobalNotice({
      type: 'success',
      text: 'File backup proyek (.json) berhasil diunduh.',
    });
  };

  return (
    <div className="min-h-screen text-slate-900">
      <Header
        schoolName={project.profile.schoolName}
        lastSavedAt={lastSavedAt}
        saveError={saveError}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        onLoadDemo={handleLoadDemo}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onResetBlank={() => {
          resetToBlank();
          setCurrentStep(1);
          setShowOnboarding(true);
        }}
      />

      <WizardNav
        currentStep={currentStep}
        onSelectStep={(s) => {
          setCurrentStep(s);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        capacityErrorCount={capacityErrorCount}
        conflictCount={conflicts.length}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6">
        {globalNotice && (
          <div
            className={`no-print card-3d flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-semibold ${
              globalNotice.type === 'success'
                ? 'text-slate-700'
                : 'border-rose-300 bg-rose-50/95 text-rose-800'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              {globalNotice.type === 'success' ? (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-emerald-400 to-teal-500 text-white shadow-sm">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </span>
              ) : (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-rose-400 to-red-600 text-white shadow-sm">
                  <AlertCircle className="h-3.5 w-3.5" />
                </span>
              )}
              {globalNotice.text}
            </span>
            <button
              type="button"
              onClick={() => setGlobalNotice(null)}
              className="ml-3 font-semibold text-blue-600 underline decoration-blue-300 underline-offset-2 hover:text-blue-800"
            >
              Tutup
            </button>
          </div>
        )}

        {showOnboarding && (
          <OnboardingBanner
            onLoadDemo={handleLoadDemo}
            onDismiss={() => {
              setShowOnboarding(false);
              setIsFirstVisit(false);
            }}
          />
        )}

        {currentStep === 1 && (
          <Step1ProfileTime
            project={project}
            onUpdate={commitUpdate}
            onNext={() => {
              setCurrentStep(2);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentStep === 2 && (
          <Step2ClassesTeachers
            project={project}
            capacityReport={capacityReport}
            onUpdate={commitUpdate}
            onPrev={() => setCurrentStep(1)}
            onNext={() => {
              setCurrentStep(3);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentStep === 3 && (
          <Step3ScheduleBoard
            project={project}
            capacityReport={capacityReport}
            conflicts={conflicts}
            onUpdate={commitUpdate}
            onPrev={() => setCurrentStep(2)}
            onNext={() => {
              setCurrentStep(4);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentStep === 4 && (
          <Step4PreviewPrint
            project={project}
            onExportJson={handleExportJson}
            onPrev={() => setCurrentStep(3)}
          />
        )}
      </main>

      <footer className="no-print mt-10 border-t border-white/80 bg-white/55 py-5 text-center backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-1.5 px-4 text-xs text-slate-500 sm:flex-row sm:gap-3">
          <span className="font-bold text-slate-700">Penyusun Jadwal Ngaja v1.0</span>
          <span className="hidden text-slate-300 sm:inline">•</span>
          <span className="rounded-full border border-blue-200/80 bg-white/90 px-3 py-0.5 font-extrabold text-blue-700 shadow-xs">
            Create by Yoyi Febra
          </span>
          <span className="hidden text-slate-300 sm:inline">•</span>
          <span>100% Client-Side (Data tersimpan aman di browser Anda)</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
