export const INDO_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const pad2 = (n: number): string => String(n).padStart(2, '0');

interface ParsedDateTime {
  day: number;
  monthIndex: number; // 0-11
  year: number;
  hour?: number;
  minute?: number;
  second?: number;
  hasTime: boolean;
}

function parseIndoOrIsoDateTime(value?: string | Date | null): ParsedDateTime | null {
  if (value === null || value === undefined) return null;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return {
      day: value.getDate(),
      monthIndex: value.getMonth(),
      year: value.getFullYear(),
      hour: value.getHours(),
      minute: value.getMinutes(),
      second: value.getSeconds(),
      hasTime: true,
    };
  }

  const s = String(value).trim();
  if (!s || s === '-') return null;

  // Format ISO / Apps Script: YYYY-MM-DD[ T]HH:mm[:ss] (tanpa timezone Z/offset)
  const isoLocal = s.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/
  );
  if (isoLocal) {
    const year = Number(isoLocal[1]);
    const monthIndex = Number(isoLocal[2]) - 1;
    const day = Number(isoLocal[3]);
    if (monthIndex >= 0 && monthIndex <= 11 && day >= 1 && day <= 31) {
      const hasTime = isoLocal[4] !== undefined && isoLocal[5] !== undefined;
      return {
        day,
        monthIndex,
        year,
        hour: hasTime ? Number(isoLocal[4]) : undefined,
        minute: hasTime ? Number(isoLocal[5]) : undefined,
        second: hasTime ? Number(isoLocal[6] ?? 0) : undefined,
        hasTime,
      };
    }
  }

  // Format Indonesia yang sudah terbentuk: dd MMMM YYYY [HH:mm[:ss]]
  const indoRegex = new RegExp(
    `^(\\d{1,2})\\s+(${INDO_MONTHS.join('|')})\\s+(\\d{4})(?:[,\\s]+(\\d{1,2})[:.](\\d{1,2})(?:[:.](\\d{1,2}))?)?$`,
    'i'
  );
  const indoMatch = s.match(indoRegex);
  if (indoMatch) {
    const day = Number(indoMatch[1]);
    const monthIdx = INDO_MONTHS.findIndex(
      (m) => m.toLowerCase() === indoMatch[2].toLowerCase()
    );
    const year = Number(indoMatch[3]);
    const hasTime = indoMatch[4] !== undefined && indoMatch[5] !== undefined;
    if (monthIdx >= 0 && day >= 1 && day <= 31) {
      return {
        day,
        monthIndex: monthIdx,
        year,
        hour: hasTime ? Number(indoMatch[4]) : undefined,
        minute: hasTime ? Number(indoMatch[5]) : undefined,
        second: hasTime ? Number(indoMatch[6] ?? 0) : undefined,
        hasTime,
      };
    }
  }

  // Format lokal Indonesia: dd/MM/yyyy[, ]HH[:.]mm[:.]ss
  const idSlash = s.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[,\s]+(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?)?$/
  );
  if (idSlash) {
    const day = Number(idSlash[1]);
    const monthIndex = Number(idSlash[2]) - 1;
    const year = Number(idSlash[3]);
    const hasTime = idSlash[4] !== undefined && idSlash[5] !== undefined;
    if (monthIndex >= 0 && monthIndex <= 11 && day >= 1 && day <= 31) {
      return {
        day,
        monthIndex,
        year,
        hour: hasTime ? Number(idSlash[4]) : undefined,
        minute: hasTime ? Number(idSlash[5]) : undefined,
        second: hasTime ? Number(idSlash[6] ?? 0) : undefined,
        hasTime,
      };
    }
  }

  // Format ISO UTC / RFC dengan timezone (mis. 2026-12-29T10:57:54.123Z)
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      day: parsed.getDate(),
      monthIndex: parsed.getMonth(),
      year: parsed.getFullYear(),
      hour: parsed.getHours(),
      minute: parsed.getMinutes(),
      second: parsed.getSeconds(),
      hasTime: /[T\s]\d{1,2}:\d{2}/.test(s),
    };
  }

  return null;
}

/**
 * Format tanggal ke standar: "dd MMMM YYYY" (contoh: "29 Desember 2026").
 */
export function formatDateIndo(
  value?: string | Date | null,
  fallback = '-'
): string {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = parseIndoOrIsoDateTime(value);
  if (!parsed) return String(value).trim() || fallback;
  return `${pad2(parsed.day)} ${INDO_MONTHS[parsed.monthIndex]} ${parsed.year}`;
}

/**
 * Format waktu ke standar 24 jam: "HH:mm:ss" (contoh: "10:57:54").
 */
export function formatTimeIndo(
  value?: string | Date | null,
  fallback = '-'
): string {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'string') {
    const timeOnly = value.trim().match(/^(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?$/);
    if (timeOnly) {
      return `${pad2(Number(timeOnly[1]))}:${pad2(Number(timeOnly[2]))}:${pad2(Number(timeOnly[3] ?? 0))}`;
    }
  }
  const parsed = parseIndoOrIsoDateTime(value);
  if (!parsed || !parsed.hasTime) return String(value).trim() || fallback;
  return `${pad2(parsed.hour ?? 0)}:${pad2(parsed.minute ?? 0)}:${pad2(parsed.second ?? 0)}`;
}

/**
 * Format tanggal & waktu ke standar: "dd MMMM YYYY HH:mm:ss"
 * (contoh: "29 Desember 2026 10:57:54"). Jika hanya tanggal, menampilkan "dd MMMM YYYY".
 */
export function formatDateTimeIndo(
  value?: string | Date | null,
  fallback = '-'
): string {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = parseIndoOrIsoDateTime(value);
  if (!parsed) return String(value).trim() || fallback;
  const datePart = `${pad2(parsed.day)} ${INDO_MONTHS[parsed.monthIndex]} ${parsed.year}`;
  if (!parsed.hasTime) return datePart;
  const timePart = `${pad2(parsed.hour ?? 0)}:${pad2(parsed.minute ?? 0)}:${pad2(parsed.second ?? 0)}`;
  return `${datePart} ${timePart}`;
}
