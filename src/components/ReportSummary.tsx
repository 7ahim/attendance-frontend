import type { ReactNode } from 'react';
import type { MonthlyReportRow } from '@/lib/types';

// Three summary cards above the report table. The numbers are only sums of the rows the
// backend already returned: nothing is calculated that the table does not already show.

function sum(rows: MonthlyReportRow[], pick: (row: MonthlyReportRow) => number): number {
  return rows.reduce((total, row) => total + pick(row), 0);
}

function SummaryCard({ title, metrics }: { title: string; metrics: { label: string; value: ReactNode }[] }) {
  return (
    <div className="card">
      <h3 className="flex items-center gap-3 text-base font-semibold">
        <span aria-hidden="true" className="icon-tile">
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="8" y="2" width="8" height="4" rx="1" />
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          </svg>
        </span>
        {title}
      </h3>
      <dl className="metric-row mt-5">
        {metrics.map((metric) => (
          <div key={metric.label} className="metric">
            <dt className="metric-label">{metric.label}</dt>
            <dd className="metric-value">{metric.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function ReportSummary({ rows }: { rows: MonthlyReportRow[] }) {
  const hours = Math.round(sum(rows, (row) => row.totalHours) * 10) / 10;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <SummaryCard
        title="Present summary"
        metrics={[
          { label: 'Days present', value: sum(rows, (row) => row.daysPresent) },
          { label: 'Late', value: sum(rows, (row) => row.lateCount) },
          { label: 'Left early', value: sum(rows, (row) => row.earlyLeaveCount) },
        ]}
      />
      <SummaryCard title="Away summary" metrics={[{ label: 'Leave days', value: sum(rows, (row) => row.leaveDays) }]} />
      <SummaryCard
        title="Work summary"
        metrics={[
          { label: 'Total hours', value: `${hours} h` },
          { label: 'Employees', value: rows.length },
        ]}
      />
    </div>
  );
}