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
  showEmployee?: boolean; // the approvals page (STEP 5) shows who asked
  actions?: (row: LeaveListItem) => ReactNode; // the approvals page adds Approve/Reject buttons
}

// Every value is rendered as plain text by React, never as HTML.
export function LeaveTable({ rows, showEmployee = false, actions }: LeaveTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg bg-white shadow">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-slate-50 text-slate-600">
          <tr>
            {showEmployee && <th className="px-3 py-2">Employee</th>}
            <th className="px-3 py-2">Dates</th>
            <th className="px-3 py-2">Reason</th>
            <th className="px-3 py-2">Status</th>
            {actions && <th className="px-3 py-2">Actions</th>}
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
              <tr key={row.id} className="border-b align-top last:border-0">
                {showEmployee && <td className="px-3 py-2">{row.userName}</td>}
                <td className="px-3 py-2">{dates}</td>
                <td className="max-w-xs break-words px-3 py-2">{row.reason}</td>
                <td className="px-3 py-2">
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                </td>
                {actions && <td className="px-3 py-2">{actions(row)}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
