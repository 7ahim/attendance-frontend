import { describe, expect, it } from 'vitest';
import {
  currentMonthLocal,
  daysAgoLocal,
  formatDate,
  formatMinutes,
  formatTime,
  todayLocal,
  toDateInput,
} from './format';

describe('format helpers', () => {
  it('turns a Date into YYYY-MM-DD with zero padding', () => {
    expect(toDateInput(new Date(2026, 2, 5))).toBe('2026-03-05');
  });

  it('daysAgoLocal(0) is today and larger numbers go back in time', () => {
    expect(daysAgoLocal(0)).toBe(todayLocal());
    expect(daysAgoLocal(30) < todayLocal()).toBe(true);
  });

  it('gives the current month as YYYY-MM', () => {
    expect(currentMonthLocal()).toMatch(/^\d{4}-\d{2}$/);
    expect(todayLocal().startsWith(currentMonthLocal())).toBe(true);
  });

  it('formats minutes as hours and minutes', () => {
    expect(formatMinutes(450)).toBe('7h 30m');
    expect(formatMinutes(5)).toBe('0h 5m');
    expect(formatMinutes(null)).toBe('-');
  });

  it('shows a dash when there is no time', () => {
    expect(formatTime(null)).toBe('-');
  });

  it('formats a date without shifting the day', () => {
    expect(formatDate('2026-03-05')).toContain('2026');
    expect(formatDate('not-a-date')).toBe('not-a-date');
  });
});