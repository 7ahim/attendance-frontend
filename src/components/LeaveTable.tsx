import type { ReactNode } from 'react';
import { formatDate } from '@/lib/format';
import type { LeaveListItem, LeaveStatus } from '@/lib/types';
import { Badge, type BadgeTone } from './Badge';

const STATUS_BADGE: Record<LeaveStatus, { tone: BadgeTone; label: string }> = {
  pending: { tone: 'amber', label: 'Pending' },
  approved: { tone: 'green', label: 'Approved' },
  rejected: { tone: 'red', label: 'Rejected' },
};

interface LeaveTableProps {
  rows: LeaveListItem[];
  showEmployee?: boolean; // the approvals page shows who asked
  actions?: (row: LeaveListItem) => ReactNode; // the approvals page adds Approve/Reject buttons
}

// Every value is rendered as plain text by React, never as HTML.
export function LeaveTable({ rows, showEmployee = false, actions }: LeaveTableProps) {
  return (
    <div className="table-wrap">
      <table className="data-table data-table-stack">
        <thead>
          <tr>
            {showEmployee && <th>Employee</th>}
            <th>Dates</th>
            <th>Reason</th>
            <th>Status</th>
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const badge = STATUS_BADGE[row.status];
            const dates =
              row.startDate === row.endDate
                ? formatDate(row.startDate)
                : `${formatDate(row.startDate)} to ${formatDate(row.endDate)}`;
            return (
              <tr key={row.id}>
                {showEmployee && <td data-label="Employee" className="align-top font-medium text-slate-900">{row.userName}</td>}
                <td data-label="Dates" className="align-top sm:whitespace-nowrap">{dates}</td>
                <td data-label="Reason" className="max-w-xs break-words align-top">{row.reason}</td>
                <td data-label="Status" className="align-top">
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                </td>
                {actions && <td data-label="" className="align-top">{actions(row)}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}