// Small helpers to show dates and times. Everything here returns plain text.

const pad = (n: number) => String(n).padStart(2, '0');

// Date -> "YYYY-MM-DD" using the browser's local calendar (the format <input type="date"> and the API use).
export function toDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayLocal(): string {
  return toDateInput(new Date());
}

// "YYYY-MM" of the current month (the format <input type="month"> and the reports API use).
export function currentMonthLocal(): string {
  return todayLocal().slice(0, 7);
}

export function daysAgoLocal(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toDateInput(date);
}

// "2026-03-05" -> "Thu, 5 Mar 2026". Built from the parts so no time zone can shift the day.
export function formatDate(ymd: string): string {
  const [year, month, day] = ymd.split('-').map(Number);
  if (!year || !month || !day) return ymd;
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// ISO timestamp from the backend -> "09:05" in the browser's time zone.
export function formatTime(iso: string | null): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// 450 -> "7h 30m"
export function formatMinutes(minutes: number | null): string {
  if (minutes === null) return '-';
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}