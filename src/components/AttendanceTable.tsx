import { formatDate, formatMinutes, formatTime } from '@/lib/format';
import type { AttendanceListItem } from '@/lib/types';
import { Badge } from './Badge';

interface AttendanceTableProps {
  rows: AttendanceListItem[];
  showEmployee?: boolean; // the team page (STEP 5) shows who each row belongs to
}

// Every value is rendered as plain text by React, never as HTML.
export function AttendanceTable({ rows, showEmployee = false }: AttendanceTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg bg-white shadow">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-slate-50 text-slate-600">
          <tr>
            <th className="px-3 py-2">Date</th>
            {showEmployee && <th className="px-3 py-2">Employee</th>}
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Check in</th>
            <th className="px-3 py-2">Check out</th>
            <th className="px-3 py-2">Hours</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id ?? `${row.userId}-${row.workDate}`} className="border-b last:border-0">
              <td className="px-3 py-2">{formatDate(row.workDate)}</td>
              {showEmployee && <td className="px-3 py-2">{row.userName}</td>}
              <td className="space-x-1 px-3 py-2">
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
              <td className="px-3 py-2">{formatTime(row.checkInAt)}</td>
              <td className="px-3 py-2">{formatTime(row.checkOutAt)}</td>
              <td className="px-3 py-2">{formatMinutes(row.workedMinutes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
