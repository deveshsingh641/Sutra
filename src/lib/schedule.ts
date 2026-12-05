import type { DayKey, SendScheduleConfig } from "@/types";

const DAY_KEYS: DayKey[] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const SUPPORTED_TIMEZONES = [
  "Asia/Kolkata",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Asia/Singapore",
] as const;

const TZ_OFFSETS_MINUTES: Record<string, number> = {
  "Asia/Kolkata": 330,
  "America/New_York": -300,
  "America/Los_Angeles": -480,
  "Europe/London": 0,
  "Asia/Singapore": 480,
};

export function getOffsetMinutesForTimezone(tz: string): number {
  return TZ_OFFSETS_MINUTES[tz] ?? 330;
}

export function getLocalDateStringInTimezone(date: Date, tz: string): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(date);
  } catch {
    const offsetMs = getOffsetMinutesForTimezone(tz) * 60 * 1000;
    return new Date(date.getTime() + offsetMs).toISOString().slice(0, 10);
  }
}

export function getDefaultWeekStartDate(now = new Date()): string {
  return getLocalDateStringInTimezone(now, "Asia/Kolkata");
}

export function addDaysToYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function getDayKeyForYmd(ymd: string): DayKey {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return DAY_KEYS[dt.getUTCDay()];
}

export function formatCalendarDayLabel(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

export function toIsoTimestampInTimezone(
  ymd: string,
  minutesFromMidnight: number,
  tz: string
): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const hrs = Math.floor(minutesFromMidnight / 60);
  const mins = minutesFromMidnight % 60;
  const offsetMinutes = getOffsetMinutesForTimezone(tz);
  const utcMs = Date.UTC(y, (m || 1) - 1, d || 1, hrs, mins) - offsetMinutes * 60 * 1000;
  return new Date(utcMs).toISOString();
}

export function formatIsoInTimezone(iso: string, tz: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: tz,
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZoneName: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export interface CalendarDaySlot {
  ymd: string;
  dayKey: DayKey;
  label: string;
  enabled: boolean;
  startMinutes: number;
  endMinutes: number;
  isPastDay: boolean;
  pastFraction: number; // 0..1 within 6 AM..9 PM grid
  hasUpcomingWindow: boolean;
}

export function buildCalendarWeekSlots(
  config: SendScheduleConfig,
  now = new Date()
): CalendarDaySlot[] {
  const nowMs = now.getTime();
  const minGrid = 6 * 60;
  const maxGrid = 21 * 60;
  const span = maxGrid - minGrid;

  const days: CalendarDaySlot[] = [];
  for (let i = 0; i < 7; i++) {
    const ymd = addDaysToYmd(config.weekStartDate, i);
    const dayKey = getDayKeyForYmd(ymd);
    const win = config.windows[dayKey];
    const windowEndIso = toIsoTimestampInTimezone(ymd, win.endMinutes, config.timezone);
    const windowEndMs = new Date(windowEndIso).getTime();

    const gridStartMs = new Date(
      toIsoTimestampInTimezone(ymd, minGrid, config.timezone)
    ).getTime();
    const gridEndMs = new Date(
      toIsoTimestampInTimezone(ymd, maxGrid, config.timezone)
    ).getTime();

    let pastFraction = 0;
    if (nowMs >= gridEndMs) pastFraction = 1;
    else if (nowMs > gridStartMs) {
      pastFraction = Math.min(1, Math.max(0, (nowMs - gridStartMs) / (span * 60 * 1000)));
    }

    const isValidWindow = win.endMinutes - win.startMinutes >= 30;
    const hasUpcomingWindow = win.enabled && isValidWindow && windowEndMs > nowMs + 60_000;

    days.push({
      ymd,
      dayKey,
      label: formatCalendarDayLabel(ymd),
      enabled: win.enabled,
      startMinutes: win.startMinutes,
      endMinutes: win.endMinutes,
      isPastDay: windowEndMs <= nowMs,
      pastFraction,
      hasUpcomingWindow,
    });
  }
  return days;
}

export function validateScheduleConfig(
  config: SendScheduleConfig,
  now = new Date()
): { valid: boolean; error?: string; eligibleSlots: CalendarDaySlot[] } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(config.weekStartDate || "")) {
    return {
      valid: false,
      error: "Select a valid calendar week start date.",
      eligibleSlots: [],
    };
  }

  for (const day of DAY_KEYS) {
    const w = config.windows[day];
    if (w.enabled && w.endMinutes - w.startMinutes < 30) {
      return {
        valid: false,
        error: `${day} window must be at least 30 minutes long (end time after start time).`,
        eligibleSlots: [],
      };
    }
  }

  const week = buildCalendarWeekSlots(config, now);
  const eligibleSlots = week.filter((d) => d.hasUpcomingWindow);
  if (eligibleSlots.length === 0) {
    return {
      valid: false,
      error:
        "No upcoming enabled windows found in this week. Pick a future date or enable an upcoming day.",
      eligibleSlots: [],
    };
  }
  return { valid: true, eligibleSlots };
}

export function assignScheduleTimestamps(
  founderIds: string[],
  config: SendScheduleConfig,
  now = new Date()
): {
  assignments: Record<string, { scheduledForIso: string; scheduledAt: string }>;
  error?: string;
} {
  const check = validateScheduleConfig(config, now);
  if (!check.valid) {
    return { assignments: {}, error: check.error };
  }

  const nowMs = now.getTime();
  const assignments: Record<string, { scheduledForIso: string; scheduledAt: string }> = {};

  founderIds.forEach((id, idx) => {
    const slot = check.eligibleSlots[idx % check.eligibleSlots.length];
    const startMs = new Date(
      toIsoTimestampInTimezone(slot.ymd, slot.startMinutes, config.timezone)
    ).getTime();
    const endMs = new Date(
      toIsoTimestampInTimezone(slot.ymd, slot.endMinutes, config.timezone)
    ).getTime();

    const effectiveStartMs = Math.max(startMs, nowMs + 5 * 60_000);
    const availableSpanMin = Math.max(
      1,
      Math.floor((endMs - effectiveStartMs) / 60_000)
    );
    const offsetMin = (idx * 23) % availableSpanMin;
    const chosenIso = new Date(
      Math.min(endMs - 60_000, effectiveStartMs + offsetMin * 60_000)
    ).toISOString();

    assignments[id] = {
      scheduledForIso: chosenIso,
      scheduledAt: formatIsoInTimezone(chosenIso, config.timezone),
    };
  });

  return { assignments };
}
