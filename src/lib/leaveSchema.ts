import { z } from 'zod';
import { todayLocal } from './format';

// Same rules as the backend (POST /leave). This is only for quick feedback;
// the backend validates again and is the one that decides.
const MAX_LEAVE_DAYS = 60;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function daysInclusive(start: string, end: string): number {
  const toUtc = (ymd: string) => {
    const [year, month, day] = ymd.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toUtc(end) - toUtc(start)) / 86_400_000) + 1;
}

export const leaveSchema = z
  .object({
    startDate: z.string().regex(DATE_PATTERN, 'Pick a date'),
    endDate: z.string().regex(DATE_PATTERN, 'Pick a date'),
    reason: z
      .string()
      .trim()
      .min(1, 'Reason is required')
      .max(500, 'Reason must be at most 500 characters'),
  })
  .superRefine((value, ctx) => {
    // Missing dates are already reported above; the checks below need real dates.
    if (!DATE_PATTERN.test(value.startDate) || !DATE_PATTERN.test(value.endDate)) return;

    if (value.startDate < todayLocal()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startDate'],
        message: 'Leave cannot start in the past',
      });
    }
    if (value.endDate < value.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'End date must not be before the start date',
      });
    } else if (daysInclusive(value.startDate, value.endDate) > MAX_LEAVE_DAYS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: `A request can cover at most ${MAX_LEAVE_DAYS} days`,
      });
    }
  });

export type LeaveFormValues = z.infer<typeof leaveSchema>;
