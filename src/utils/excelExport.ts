import type { ScheduleProject } from '../types/schedule';
import { DAY_LABELS } from '../data/presets';
import { analyzeCapacity } from '../engine/capacity';
import {
  computeSlotTimes,
  getFixedOverride,
  getSortedSlotRows,
  isClassDismissed,
  makeCellKey,
} from '../engine/timeUtils';

function hexToArgb(hex: string, alpha = 'FF'): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 6) return `${alpha}${clean.toUpperCase()}`;
  return `${alpha}E2E8F0`;
}

function lightenHexToArgb(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return 'FFF1F5F9';
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  const mix = (v: number) => Math.round(v + (255 - v) * 0.84);
  const toHex = (v: number) => mix(v).toString(16).padStart(2, '0').toUpperCase();
  return `FF${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function sanitizeSheetName(name: string, used: Set<string>): string {
  let clean = name.replace(/[\\/*?:[\]]/g, '').trim().slice(0, 28) || 'Sheet';
  let candidate = clean;
  let counter = 2;
  while (used.has(candidate.toLowerCase())) {
    candidate = `${clean.slice(0, 24)} (${counter})`;
    counter++;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

export async function exportScheduleToExcel(project: ScheduleProject): Promise<void> {
  const ExcelJSModule = await import('exceljs');
  const ExcelJS = ExcelJSModule.default ?? ExcelJSModule;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Penyusun Jadwal Ngaja — Create by Yoyi Febra';
  workbook.created = new Date();

  const { profile, timeConfig, classes, teachers, subjects, schedule } = project;
  const slotRows = getSortedSlotRows(timeConfig);
  const slotTimes = computeSlotTimes(timeConfig);
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const capacity = analyzeCapacity(project);
  const usedSheetNames = new Set<string>();

  const thinBorder = {
    top: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
  };

  // ============================================
  // SHEET 1: MASTER GRID (Semua Kelas)
  // ============================================
  const masterSheet = workbook.addWorksheet(sanitizeSheetName('Master Grid', usedSheetNames), {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  const totalCols = 3 + Math.max(1, classes.length);
  masterSheet.mergeCells(1, 1, 1, totalCols);
  const titleCell = masterSheet.getCell(1, 1);
  titleCell.value = `JADWAL PELAJARAN - ${(profile.schoolName || 'SEKOLAH DASAR').toUpperCase()}`;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

  masterSheet.mergeCells(2, 1, 2, totalCols);
  const subCell = masterSheet.getCell(2, 1);
  subCell.value = `Tahun Ajaran ${profile.academicYear || '-'} | Semester ${profile.semester} | ${profile.address || ''}`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };

  masterSheet.addRow([]);

  const headerRow = masterSheet.addRow([
    'Hari',
    'Jam',
    'Waktu',
    ...classes.map((c) => c.name),
  ]);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = thinBorder;
  });

  for (const day of timeConfig.activeDays) {
    const startRowIdx = masterSheet.rowCount + 1;
    for (const row of slotRows) {
      const timeRange = slotTimes[row.id]?.rangeLabel ?? '';
      const values: string[] = [DAY_LABELS[day], row.label, timeRange];

      if (row.kind === 'break') {
        for (const cls of classes) {
          values.push(isClassDismissed(timeConfig, cls.id, day, row.id) ? '-' : row.label);
        }
      } else {
        for (const cls of classes) {
          if (isClassDismissed(timeConfig, cls.id, day, row.id)) {
            values.push('Pulang');
          } else {
            const fixed = getFixedOverride(timeConfig, cls.id, day, row.id);
            if (fixed) {
              values.push(fixed.label);
            } else {
              const entry = schedule[makeCellKey(cls.id, day, row.id)];
              if (entry) {
                const subj = subjectMap.get(entry.subjectId);
                const tch = teacherMap.get(entry.teacherId);
                values.push(`${subj?.code ?? subj?.name ?? ''}\n(${tch?.initials ?? ''})`);
              } else {
                values.push('');
              }
            }
          }
        }
      }

      const excelRow = masterSheet.addRow(values);
      excelRow.height = row.kind === 'break' ? 18 : 28;
      excelRow.eachCell((cell, colNumber) => {
        cell.border = thinBorder;
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF0F172A' } };

        if (colNumber <= 3) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          if (colNumber === 1) cell.font = { name: 'Calibri', size: 10, bold: true };
          return;
        }

        const cls = classes[colNumber - 4];
        if (!cls) return;

        if (row.kind === 'break') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
          cell.font = { name: 'Calibri', size: 8, italic: true, color: { argb: 'FF92400E' } };
          return;
        }

        if (isClassDismissed(timeConfig, cls.id, day, row.id)) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
          cell.font = { name: 'Calibri', size: 8, italic: true, color: { argb: 'FF94A3B8' } };
          return;
        }

        const fixed = getFixedOverride(timeConfig, cls.id, day, row.id);
        if (fixed) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
          cell.font = { name: 'Calibri', size: 8, bold: true, color: { argb: 'FF0369A1' } };
          return;
        }

        const entry = schedule[makeCellKey(cls.id, day, row.id)];
        if (entry) {
          const tch = teacherMap.get(entry.teacherId);
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: lightenHexToArgb(tch?.color ?? '#3B82F6') },
          };
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
        }
      });
    }
    const endRowIdx = masterSheet.rowCount;
    if (endRowIdx > startRowIdx) {
      masterSheet.mergeCells(startRowIdx, 1, endRowIdx, 1);
    }
  }

  // Signature block on Master Sheet
  masterSheet.addRow([]);
  const sigStartCol = Math.max(2, totalCols - 2);
  const sigRow1 = masterSheet.addRow([]);
  sigRow1.getCell(sigStartCol).value = `${profile.approvalCity || 'Kota'}, ${profile.approvalDate || ''}`;
  const sigRow2 = masterSheet.addRow([]);
  sigRow2.getCell(sigStartCol).value = 'Kepala Sekolah,';
  masterSheet.addRow([]);
  masterSheet.addRow([]);
  const sigRow3 = masterSheet.addRow([]);
  sigRow3.getCell(sigStartCol).value = profile.principalName || '(........................................)';
  sigRow3.getCell(sigStartCol).font = { name: 'Calibri', size: 10, bold: true, underline: true };
  const sigRow4 = masterSheet.addRow([]);
  sigRow4.getCell(sigStartCol).value = `NIP. ${profile.principalNip || '-'}`;

  masterSheet.columns = [
    { width: 12 },
    { width: 12 },
    { width: 14 },
    ...classes.map(() => ({ width: 16 })),
  ];

  // ============================================
  // SHEET 2: REKAP BEBAN GURU
  // ============================================
  const teacherSheet = workbook.addWorksheet(sanitizeSheetName('Rekap Guru', usedSheetNames));
  teacherSheet.mergeCells('A1:G1');
  teacherSheet.getCell('A1').value = `REKAPITULASI BEBAN MENGAJAR GURU - ${(profile.schoolName || 'SD').toUpperCase()}`;
  teacherSheet.getCell('A1').font = { name: 'Calibri', size: 13, bold: true };
  teacherSheet.getCell('A1').alignment = { horizontal: 'center' };
  teacherSheet.addRow([]);

  const tHeader = teacherSheet.addRow([
    'Inisial',
    'Nama Guru',
    'Peran',
    'Hari Libur / Blokir',
    'Beban JP',
    'Terjadwal JP',
    'Slot Tersedia',
  ]);
  tHeader.height = 22;
  tHeader.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = thinBorder;
  });

  for (const stat of capacity.teacherStats) {
    const t = teacherMap.get(stat.teacherId);
    const blockedText =
      t && t.availability.blockedDays.length > 0
        ? t.availability.blockedDays.map((d) => DAY_LABELS[d]).join(', ')
        : 'Aktif semua hari';
    const r = teacherSheet.addRow([
      t?.initials ?? '-',
      stat.teacherName,
      stat.role === 'specialist' ? 'Guru Mapel Keliling' : 'Guru Kelas',
      blockedText,
      stat.assignedJp,
      stat.scheduledJp,
      stat.availableSlots,
    ]);
    r.eachCell((cell, idx) => {
      cell.border = thinBorder;
      cell.alignment = {
        horizontal: idx === 2 || idx === 4 ? 'left' : 'center',
        vertical: 'middle',
      };
      if (idx === 1 && t?.color) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: hexToArgb(t.color) } };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      }
      if (stat.isOverloaded && idx >= 5) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB91C1C' } };
      }
    });
  }

  teacherSheet.columns = [
    { width: 10 },
    { width: 28 },
    { width: 22 },
    { width: 24 },
    { width: 12 },
    { width: 14 },
    { width: 14 },
  ];

  // ============================================
  // SHEET 3+: JADWAL PER KELAS
  // ============================================
  for (const cls of classes) {
    const ws = workbook.addWorksheet(sanitizeSheetName(cls.name, usedSheetNames), {
      pageSetup: { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 },
    });
    const colCount = 2 + timeConfig.activeDays.length;
    ws.mergeCells(1, 1, 1, colCount);
    ws.getCell(1, 1).value = `JADWAL PELAJARAN ${cls.name.toUpperCase()} - ${(profile.schoolName || 'SD').toUpperCase()}`;
    ws.getCell(1, 1).font = { name: 'Calibri', size: 13, bold: true };
    ws.getCell(1, 1).alignment = { horizontal: 'center' };

    ws.mergeCells(2, 1, 2, colCount);
    ws.getCell(2, 1).value = `Tahun Ajaran ${profile.academicYear} | Semester ${profile.semester}`;
    ws.getCell(2, 1).font = { name: 'Calibri', size: 10, italic: true };
    ws.getCell(2, 1).alignment = { horizontal: 'center' };
    ws.addRow([]);

    const h = ws.addRow(['Jam', 'Waktu', ...timeConfig.activeDays.map((d) => DAY_LABELS[d])]);
    h.height = 22;
    h.eachCell((cell) => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = thinBorder;
    });

    for (const row of slotRows) {
      const timeRange = slotTimes[row.id]?.rangeLabel ?? '';
      const vals: string[] = [row.label, timeRange];
      for (const day of timeConfig.activeDays) {
        if (row.kind === 'break') {
          vals.push(isClassDismissed(timeConfig, cls.id, day, row.id) ? '-' : row.label);
        } else if (isClassDismissed(timeConfig, cls.id, day, row.id)) {
          vals.push('Sudah Pulang');
        } else {
          const fixed = getFixedOverride(timeConfig, cls.id, day, row.id);
          if (fixed) {
            vals.push(fixed.label);
          } else {
            const entry = schedule[makeCellKey(cls.id, day, row.id)];
            if (entry) {
              const subj = subjectMap.get(entry.subjectId);
              const tch = teacherMap.get(entry.teacherId);
              vals.push(`${subj?.name ?? ''}\n(${tch?.initials ?? ''})`);
            } else {
              vals.push('');
            }
          }
        }
      }
      const r = ws.addRow(vals);
      r.height = row.kind === 'break' ? 18 : 30;
      r.eachCell((cell, colIdx) => {
        cell.border = thinBorder;
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.font = { name: 'Calibri', size: 9 };
        if (row.kind === 'break' && colIdx > 2) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
          cell.font = { name: 'Calibri', size: 8, italic: true, color: { argb: 'FF92400E' } };
        }
      });
    }

    ws.columns = [
      { width: 12 },
      { width: 14 },
      ...timeConfig.activeDays.map(() => ({ width: 20 })),
    ];
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const safeName = (profile.schoolName || 'jadwal-guru-sd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const filename = `${safeName || 'jadwal-guru-sd'}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
