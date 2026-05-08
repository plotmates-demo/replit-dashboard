export type TimeRangeId = "24h" | "7d" | "today" | "yesterday";

export interface TimeRange {
  id: TimeRangeId;
  label: string;
  fromMs: number;
  toMs: number;
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

function startOfLocalDay(d: Date): Date {
  const next = new Date(d);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function buildTimeRange(id: TimeRangeId, now: Date = new Date()): TimeRange {
  const nowMs = now.getTime();
  switch (id) {
    case "24h":
      return { id, label: "Last 24h", fromMs: nowMs - DAY_MS, toMs: nowMs };
    case "7d":
      return { id, label: "Last 7d", fromMs: nowMs - 7 * DAY_MS, toMs: nowMs };
    case "today": {
      const start = startOfLocalDay(now).getTime();
      return { id, label: "Today", fromMs: start, toMs: nowMs };
    }
    case "yesterday": {
      const startToday = startOfLocalDay(now).getTime();
      return {
        id,
        label: "Yesterday",
        fromMs: startToday - DAY_MS,
        toMs: startToday - 1,
      };
    }
  }
}

export const TIME_RANGE_OPTIONS: { id: TimeRangeId; label: string }[] = [
  { id: "24h", label: "Last 24h" },
  { id: "7d", label: "Last 7d" },
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
];

export function formatTimestamp(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatBinTick(ms: number, bucketMs: number): string {
  const d = new Date(ms);
  if (bucketMs >= DAY_MS) {
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatPercent(ratio: number): string {
  return `${(ratio * 100).toFixed(1)}%`;
}

export function formatInteger(n: number): string {
  return n.toLocaleString();
}

/** Format epoch ms as "YYYY-MM-DD" in local time, suitable for <input type="date">. */
export function toDateInputValue(ms: number): string {
  const d = new Date(ms);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/** Parse "YYYY-MM-DD" as the start of that day in local time. */
export function dateInputToFromMs(value: string): number | null {
  if (!value) return null;
  const t = new Date(`${value}T00:00:00`).getTime();
  return Number.isFinite(t) ? t : null;
}

/** Parse "YYYY-MM-DD" as the end of that day in local time (inclusive). */
export function dateInputToToMs(value: string): number | null {
  if (!value) return null;
  const t = new Date(`${value}T23:59:59.999`).getTime();
  return Number.isFinite(t) ? t : null;
}
