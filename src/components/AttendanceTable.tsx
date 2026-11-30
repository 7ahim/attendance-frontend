import { formatDate, formatMinutes, formatTime } from '@/lib/format';
import type { AttendanceListItem } from '@/lib/types';
import { Avatar } from './Avatar';
import { Badge } from './Badge';

interface AttendanceTableProps {
  rows: AttendanceListItem[];
  showEmployee?: boolean; // the team page shows who each row belongs to
}

// Every value is rendered as plain text by React, never as HTML.
export function AttendanceTable({ rows, showEmployee = false }: AttendanceTableProps) {
  return (
    <div className="table-wrap">
      <table className="data-table data-table-stack">
        <thead>
          <tr>
            <th>Date</th>
            {showEmployee && <th>Employee</th>}
            <th>Status</th>
            <th>Clock-in &amp; Out</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id ?? `${row.userId}-${row.workDate}`}>
              <td data-label="Date" className="whitespace-nowrap font-medium text-slate-900">{formatDate(row.workDate)}</td>
              {showEmployee && (
                <td data-label="Employee">
                  <div className="flex items-center gap-3">
                    <Avatar name={row.userName} />
                    <span className="font-medium text-slate-900">{row.userName}</span>
                  </div>
                </td>
              )}
              <td data-label="Status" className="space-x-1">
                {row.status === 'on_leave' ? (
                  <Badge tone="blue">On leave</Badge>
                ) : row.checkOutAt ? (
                  <Badge tone="green">Present</Badge>
                ) : (
                  <Badge tone="slate">In progress</Badge>
                )}
                {row.isLate && <Badge tone="amber">Late</Badge>}
                {row.leftEarly && <Badge tone="orange">Left early</Badge>}
              </td>
              <td data-label="Clock-in & Out">
                {row.checkInAt ? (
                  // check-in time, a line with the hours worked, check-out time.
                  // A late check-in and an early check-out are shown in orange.
                  <div className="flex items-center gap-3 whitespace-nowrap tabular-nums">
                    <span className={`font-medium ${row.isLate ? 'text-orange-600' : 'text-slate-900'}`}>
                      {formatTime(row.checkInAt)}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-slate-500">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                      <span aria-hidden="true" className="h-px w-4 bg-slate-300" />
                      <span>{formatMinutes(row.workedMinutes)}</span>
                      <span aria-hidden="true" className="h-px w-4 bg-slate-300" />
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                    </span>
                    <span
                      className={`font-medium ${
                        !row.checkOutAt ? 'text-slate-400' : row.leftEarly ? 'text-orange-600' : 'text-slate-900'
                      }`}
                    >
                      {formatTime(row.checkOutAt)}
                    </span>
                  </div>
                ) : (
                  <span className="text-slate-400">-</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}