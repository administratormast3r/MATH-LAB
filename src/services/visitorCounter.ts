export interface VisitorStats {
  totalVisits: number;
  uniqueVisitors: number;
  todayVisits: number;
  todayDate: string;
  source: 'server' | 'local';
}

const VISITOR_ID_KEY = 'aha_visitor_id_v1';
const SESSION_COUNTED_KEY = 'aha_visitor_counted_v1';
const LOCAL_FALLBACK_KEY = 'aha_visitor_fallback_v1';

function getTodayDateKey(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing && /^[A-Za-z0-9_-]{4,64}$/.test(existing)) {
      return existing;
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/[^A-Za-z0-9]/g, '').slice(0, 24)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    const nextId = `v_${randomPart}`;
    window.localStorage.setItem(VISITOR_ID_KEY, nextId);
    return nextId;
  } catch {
    return '';
  }
}

function readLocalFallback(increment: boolean): VisitorStats {
  const today = getTodayDateKey();
  try {
    const raw = window.localStorage.getItem(LOCAL_FALLBACK_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<VisitorStats>) : {};
    const prevDate = typeof parsed.todayDate === 'string' ? parsed.todayDate : '';
    let totalVisits = Math.max(0, Number(parsed.totalVisits) || 0);
    let uniqueVisitors = Math.max(0, Number(parsed.uniqueVisitors) || 0);
    let todayVisits = prevDate === today ? Math.max(0, Number(parsed.todayVisits) || 0) : 0;

    if (increment) {
      totalVisits += 1;
      todayVisits += 1;
      if (uniqueVisitors === 0) uniqueVisitors = 1;
      window.localStorage.setItem(
        LOCAL_FALLBACK_KEY,
        JSON.stringify({ totalVisits, uniqueVisitors, todayVisits, todayDate: today })
      );
    }

    return { totalVisits, uniqueVisitors, todayVisits, todayDate: today, source: 'local' };
  } catch {
    return { totalVisits: 1, uniqueVisitors: 1, todayVisits: 1, todayDate: today, source: 'local' };
  }
}

/**
 * Mencatat kunjungan (maks. 1 kali per sesi browser) dan mengembalikan statistik
 * pengunjung real dari server (/api/visitors), dengan fallback localStorage bila offline.
 */
export async function recordAndFetchVisitorStats(): Promise<VisitorStats> {
  if (typeof window === 'undefined') {
    return {
      totalVisits: 0,
      uniqueVisitors: 0,
      todayVisits: 0,
      todayDate: getTodayDateKey(),
      source: 'local',
    };
  }

  const visitorId = getOrCreateVisitorId();
  let alreadyCounted = false;
  try {
    alreadyCounted = window.sessionStorage.getItem(SESSION_COUNTED_KEY) === '1';
  } catch {
    alreadyCounted = false;
  }

  try {
    const resp = alreadyCounted
      ? await fetch('/api/visitors', { method: 'GET', cache: 'no-store' })
      : await fetch('/api/visitors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitorId }),
          cache: 'no-store',
        });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }

    const json = (await resp.json()) as {
      success?: boolean;
      totalVisits?: number;
      uniqueVisitors?: number;
      todayVisits?: number;
      todayDate?: string;
    };

    if (!json.success) {
      throw new Error('Respons tidak valid');
    }

    if (!alreadyCounted) {
      try {
        window.sessionStorage.setItem(SESSION_COUNTED_KEY, '1');
      } catch {
        // ignore storage errors
      }
    }

    const stats: VisitorStats = {
      totalVisits: Math.max(0, Number(json.totalVisits) || 0),
      uniqueVisitors: Math.max(0, Number(json.uniqueVisitors) || 0),
      todayVisits: Math.max(0, Number(json.todayVisits) || 0),
      todayDate: typeof json.todayDate === 'string' ? json.todayDate : getTodayDateKey(),
      source: 'server',
    };

    try {
      window.localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(stats));
    } catch {
      // ignore storage errors
    }

    return stats;
  } catch {
    if (!alreadyCounted) {
      try {
        window.sessionStorage.setItem(SESSION_COUNTED_KEY, '1');
      } catch {
        // ignore
      }
    }
    return readLocalFallback(!alreadyCounted);
  }
}
