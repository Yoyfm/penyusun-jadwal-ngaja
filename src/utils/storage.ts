import type { ScheduleProject } from '../types/schedule';
import { createBlankProject } from '../data/presets';

const STORAGE_KEY = 'jadwal_guru_sd_anti_bentrok_v1';

export function loadProjectFromStorage(): { project: ScheduleProject; isFirstVisit: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { project: createBlankProject(), isFirstVisit: true };
    }
    const parsed = JSON.parse(raw) as ScheduleProject;
    if (!isValidProject(parsed)) {
      return { project: createBlankProject(), isFirstVisit: true };
    }
    return { project: parsed, isFirstVisit: false };
  } catch {
    return { project: createBlankProject(), isFirstVisit: true };
  }
}

export function saveProjectToStorage(project: ScheduleProject): boolean {
  try {
    const payload: ScheduleProject = {
      ...project,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function isValidProject(data: unknown): data is ScheduleProject {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Partial<ScheduleProject>;
  return (
    obj.schemaVersion === '1.0' &&
    typeof obj.profile === 'object' &&
    obj.profile !== null &&
    typeof obj.timeConfig === 'object' &&
    obj.timeConfig !== null &&
    Array.isArray(obj.timeConfig.activeDays) &&
    Array.isArray(obj.timeConfig.slotRows) &&
    Array.isArray(obj.classes) &&
    Array.isArray(obj.teachers) &&
    Array.isArray(obj.subjects) &&
    Array.isArray(obj.assignments) &&
    typeof obj.schedule === 'object' &&
    obj.schedule !== null
  );
}

export function exportProjectJson(project: ScheduleProject): void {
  const safeName = (project.profile.schoolName || 'jadwal-guru-sd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const filename = `${safeName || 'jadwal-guru-sd'}-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function parseImportedProjectFile(file: File): Promise<ScheduleProject> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!isValidProject(parsed)) {
    throw new Error(
      'Format file JSON tidak valid atau bukan file proyek Jadwal Mengajar Guru SD v1.0.'
    );
  }
  return parsed;
}
