import { describe, expect, it } from 'vitest';
import { daysAgoLocal, todayLocal } from './format';
import { leaveSchema } from './leaveSchema';

// daysAgoLocal with a negative number looks into the future.
const inDays = (n: number) => daysAgoLocal(-n);

function errorsFor(input: { startDate: string; endDate: string; reason: string }) {
  const result = leaveSchema.safeParse(input);
  return result.success ? {} : result.error.flatten().fieldErrors;
}

describe('leaveSchema', () => {
  it('accepts a valid request and trims the reason', () => {
    const result = leaveSchema.safeParse({
      startDate: inDays(1),
      endDate: inDays(3),
      reason: '  Family event  ',
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.reason).toBe('Family event');
  });

  it('allows leave that starts today', () => {
    const today = todayLocal();
    expect(leaveSchema.safeParse({ startDate: today, endDate: today, reason: 'Doctor' }).success).toBe(
      true,
    );
  });

  it('asks for both dates and a reason', () => {
    const errors = errorsFor({ startDate: '', endDate: '', reason: '   ' });

    expect(errors.startDate?.[0]).toBe('Pick a date');
    expect(errors.endDate?.[0]).toBe('Pick a date');
    expect(errors.reason?.[0]).toBe('Reason is required');
  });

  it('rejects a start date in the past', () => {
    const errors = errorsFor({ startDate: daysAgoLocal(1), endDate: inDays(2), reason: 'x' });
    expect(errors.startDate?.[0]).toBe('Leave cannot start in the past');
  });

  it('rejects an end date before the start date', () => {
    const errors = errorsFor({ startDate: inDays(5), endDate: inDays(2), reason: 'x' });
    expect(errors.endDate?.[0]).toMatch(/must not be before/i);
  });

  it('allows exactly 60 days but not 61', () => {
    const ok = errorsFor({ startDate: inDays(1), endDate: inDays(60), reason: 'x' });
    const tooLong = errorsFor({ startDate: inDays(1), endDate: inDays(61), reason: 'x' });

    expect(ok.endDate).toBeUndefined();
    expect(tooLong.endDate?.[0]).toMatch(/at most 60 days/i);
  });

  it('rejects a reason longer than 500 characters', () => {
    const errors = errorsFor({ startDate: inDays(1), endDate: inDays(1), reason: 'a'.repeat(501) });
    expect(errors.reason?.[0]).toMatch(/at most 500/i);
  });
});
