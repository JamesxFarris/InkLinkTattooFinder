const DAY_NAMES = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

// Primary IANA time zone for each US state (+ DC, PR, etc.)
const STATE_TIMEZONE: Record<string, string> = {
  AL: "America/Chicago",
  AK: "America/Anchorage",
  AZ: "America/Phoenix",
  AR: "America/Chicago",
  CA: "America/Los_Angeles",
  CO: "America/Denver",
  CT: "America/New_York",
  DE: "America/New_York",
  DC: "America/New_York",
  FL: "America/New_York",
  GA: "America/New_York",
  HI: "Pacific/Honolulu",
  ID: "America/Boise",
  IL: "America/Chicago",
  IN: "America/Indiana/Indianapolis",
  IA: "America/Chicago",
  KS: "America/Chicago",
  KY: "America/New_York",
  LA: "America/Chicago",
  ME: "America/New_York",
  MD: "America/New_York",
  MA: "America/New_York",
  MI: "America/Detroit",
  MN: "America/Chicago",
  MS: "America/Chicago",
  MO: "America/Chicago",
  MT: "America/Denver",
  NE: "America/Chicago",
  NV: "America/Los_Angeles",
  NH: "America/New_York",
  NJ: "America/New_York",
  NM: "America/Denver",
  NY: "America/New_York",
  NC: "America/New_York",
  ND: "America/Chicago",
  OH: "America/New_York",
  OK: "America/Chicago",
  OR: "America/Los_Angeles",
  PA: "America/New_York",
  PR: "America/Puerto_Rico",
  RI: "America/New_York",
  SC: "America/New_York",
  SD: "America/Chicago",
  TN: "America/Chicago",
  TX: "America/Chicago",
  UT: "America/Denver",
  VT: "America/New_York",
  VA: "America/New_York",
  WA: "America/Los_Angeles",
  WV: "America/New_York",
  WI: "America/Chicago",
  WY: "America/Denver",
};

function getLocalTime(timeZone: string): { day: number; hours: number; minutes: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "numeric",
    weekday: "short",
    hour12: false,
  }).formatToParts(now);

  let hours = 0;
  let minutes = 0;
  let weekday = "";
  for (const p of parts) {
    if (p.type === "hour") hours = parseInt(p.value) % 24; // midnight can be "24"
    if (p.type === "minute") minutes = parseInt(p.value);
    if (p.type === "weekday") weekday = p.value;
  }

  const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return { day: dayMap[weekday] ?? 0, hours, minutes };
}

function parseTime(str: string, fallbackPeriod?: string): number | null {
  // Matches "9:00 AM", "10:30 PM", "9AM", and "1:00" when the period is implied
  const match = str.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  const period = (match?.[3] ?? fallbackPeriod)?.toLowerCase();
  if (!match || !period) return null;
  let hours = parseInt(match[1]) % 12;
  if (period === "pm") hours += 12;
  return hours * 60 + (match[2] ? parseInt(match[2]) : 0);
}

/**
 * Opening periods for one day, in minutes since midnight. Handles split shifts
 * ("10:00 AM - 2:00 PM, 3:00 PM - 7:00 PM") and "Open 24 hours". A close at or
 * before the open means it runs past midnight. Null means unreadable.
 */
export function parseDayHours(value: string): { open: number; close: number }[] | null {
  const text = value.trim();
  if (!text || /^closed$/i.test(text)) return [];
  if (/24 hours/i.test(text)) return [{ open: 0, close: 1440 }];
  const periods = text.split(",").map((range) => {
    const [from, to, extra] = range.split(/\s*[-–—]\s*/);
    if (!from || !to || extra) return null;
    const close = parseTime(to);
    const open = parseTime(from, to.match(/(am|pm)\s*$/i)?.[1]);
    return open === null || close === null ? null : { open, close };
  });
  return periods.every((p) => p !== null) ? periods : null;
}

export function isOpenNow(
  hours: Record<string, string> | null | undefined,
  stateAbbreviation?: string
): { open: boolean; label: string } {
  if (!hours) return { open: false, label: "" };

  const timeZone = stateAbbreviation
    ? STATE_TIMEZONE[stateAbbreviation.toUpperCase()] ?? "America/New_York"
    : "America/New_York";

  const local = getLocalTime(timeZone);
  const now = local.hours * 60 + local.minutes;
  const today = parseDayHours(hours[DAY_NAMES[local.day]] ?? "");
  const yesterday = parseDayHours(hours[DAY_NAMES[(local.day + 6) % 7]] ?? "");

  const isOpen =
    (today ?? []).some(({ open, close }) => now >= open && (close <= open || now < close)) ||
    // Last night's hours can run past midnight into today
    (yesterday ?? []).some(({ open, close }) => close <= open && now < close);

  if (isOpen) return { open: true, label: "Open Now" };
  return { open: false, label: today ? "Closed" : "" };
}
