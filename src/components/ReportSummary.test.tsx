import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { MonthlyReportRow } from '@/lib/types';
import { ReportSummary } from './ReportSummary';

function row(overrides: Partial<MonthlyReportRow>): MonthlyReportRow {
  return {
    userId: 'u1',
    name: 'Eva',
    email: 'eva@example.com',
    departmentName: null,
    daysPresent: 0,
    lateCount: 0,
    earlyLeaveCount: 0,
    leaveDays: 0,
    totalMinutes: 0,
    totalHours: 0,
    ...overrides,
  };
}

describe('ReportSummary', () => {
  it('adds up the rows of the report', () => {
    render(
      <ReportSummary
        rows={[
          row({ daysPresent: 20, lateCount: 2, earlyLeaveCount: 1, leaveDays: 4, totalHours: 160 }),
          row({ userId: 'u2', daysPresent: 10, lateCount: 1, totalHours: 80.5 }),
        ]}
      />,
    );

    expect(screen.getByText('30')).toBeInTheDocument(); // days present
    expect(screen.getByText('3')).toBeInTheDocument(); // late
    expect(screen.getByText('1')).toBeInTheDocument(); // left early
    expect(screen.getByText('4')).toBeInTheDocument(); // leave days
    expect(screen.getByText('240.5 h')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument(); // employees
  });
});