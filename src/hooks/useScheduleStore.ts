import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScheduleProject } from '../types/schedule';
import { createBlankProject, createDemoProject } from '../data/presets';
import { loadProjectFromStorage, saveProjectToStorage } from '../utils/storage';

const MAX_HISTORY = 30;

export function useScheduleStore() {
  const initialRef = useRef<{ project: ScheduleProject; isFirstVisit: boolean } | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadProjectFromStorage();
  }

  const [project, setProjectRaw] = useState<ScheduleProject>(initialRef.current.project);
  const [isFirstVisit, setIsFirstVisit] = useState<boolean>(initialRef.current.isFirstVisit);
  const [past, setPast] = useState<ScheduleProject[]>([]);
  const [future, setFuture] = useState<ScheduleProject[]>([]);
  const [lastSavedAt, setLastSavedAt] = useState<string>(() =>
    new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [saveError, setSaveError] = useState<string | null>(null);

  // Auto-save to LocalStorage on every project change
  useEffect(() => {
    const ok = saveProjectToStorage(project);
    if (ok) {
      setSaveError(null);
      setLastSavedAt(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    } else {
      setSaveError('Penyimpanan lokal penuh. Coba hapus logo berukuran besar atau ekspor JSON.');
    }
  }, [project]);

  const commitUpdate = useCallback(
    (updater: (prev: ScheduleProject) => ScheduleProject, recordHistory = true) => {
      setProjectRaw((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        if (recordHistory) {
          setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
          setFuture([]);
        }
        return { ...next, updatedAt: new Date().toISOString() };
      });
      setIsFirstVisit(false);
    },
    []
  );

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setProjectRaw((current) => {
        setFuture((f) => [current, ...f.slice(0, MAX_HISTORY - 1)]);
        return previous;
      });
      return prevPast.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setProjectRaw((current) => {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), current]);
        return next;
      });
      return prevFuture.slice(1);
    });
  }, []);

  const loadDemo = useCallback(() => {
    commitUpdate(() => createDemoProject(), true);
  }, [commitUpdate]);

  const resetToBlank = useCallback(() => {
    commitUpdate(() => createBlankProject(), true);
  }, [commitUpdate]);

  const replaceProject = useCallback(
    (imported: ScheduleProject) => {
      commitUpdate(() => imported, true);
    },
    [commitUpdate]
  );

  return {
    project,
    isFirstVisit,
    setIsFirstVisit,
    commitUpdate,
    undo,
    redo,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    lastSavedAt,
    saveError,
    loadDemo,
    resetToBlank,
    replaceProject,
  };
}
