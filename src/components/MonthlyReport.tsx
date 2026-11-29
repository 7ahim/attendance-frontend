'use client';

import { useState } from 'react';
import { useApiData } from '@/hooks/useApiData';
import { api, ApiError, errorMessage } from '@/lib/api';
import { saveBlob } from '@/lib/download';
import { currentMonthLocal } from '@/lib/format';
import { useAuth } from './AuthProvider';
import { PeoplePicker, type PeopleSelection } from './PeoplePicker';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

// The backend decides which people a report may contain. The CSV is built by the backend too:
// we fetch it with the login cookie and only hand the finished file to the browser.
export function MonthlyReport() {
  const { expireSession } = useAuth();
  const [month, setMonth] = useState(currentMonthLocal());
  const [people, setPeople] = useState<PeopleSelection>({ departmentId: '', userId: '' });
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const monthError = MONTH_PATTERN.test(month) ? null : 'Pick a month.';
  const query = { month, departmentId: people.departmentId, userId: people.userId };

  const { data, error, loading, reload } = useApiData(
    async () => {
      if (monthError) return null; // do not bother the backend with an impossible month
      return api.monthlyReport(query);
    },
    `${month}|${people.departmentId}|${people.userId}`,
  );

  async function downloadCsv() {
    setDownloading(true);
    setDownloadError(null);
    try {
      const blob = await api.monthlyReportCsv(query);
      saveBlob(blob, `attendance-report-${month}.csv`); // the month was validated above
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        expireSession();
        return;
      }
      setDownloadError(errorMessage(err));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section aria-labelledby="report-heading">
      <h2 id="report-heading" className="sr-only">
        Monthly attendance summary
      </h2>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="report-month" className="block text-sm">
            Month
          </label>
          <input
            id="report-month"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded border border-slate-300 px-2 py-1"
          />
        </div>
        <PeoplePicker value={people} onChange={setPeople} />
        <button
          type="button"
          onClick={downloadCsv}
          disabled={downloading || monthError !== null}
          className="rounded bg-slate-900 px-4 py-1.5 text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {downloading ? 'Downloading...' : 'Download CSV'}
        </button>
      </div>

      {downloadError && (
        <p role="alert" className="mt-3 rounded border border-red-200 bg-red-50 p-2 text-sm text-red-800">
          {downloadError}
        </p>
      )}

      <div className="mt-4">
        {monthError ? (
          <p role="alert" className="text-sm text-red-700">
            {monthError}
          </p>
        ) : error ? (
          <div role="alert" className="rounded border border-red-200 bg-red-50 p-4 text-red-800">
            <p>{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-2 rounded bg-red-700 px-3 py-1 text-white hover:bg-red-800"
            >
              Try again
            </button>
          </div>
        ) : loading && !data ? (
          <p role="status" className="text-slate-600">
            Loading report...
          </p>
        ) : data && data.data.length === 0 ? (
          <p className="rounded bg-white p-4 text-slate-600 shadow">No data for this selection.</p>
        ) : data ? (
          <div className="overflow-x-auto rounded-lg bg-white shadow">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">Employee</th>
                  <th className="px-3 py-2">Department</th>
                  <th className="px-3 py-2">Days present</th>
                  <th className="px-3 py-2">Late</th>
                  <th className="px-3 py-2">Left early</th>
                  <th className="px-3 py-2">Leave days</th>
                  <th className="px-3 py-2">Total hours</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((row) => (
                  <tr key={row.userId} className="border-b last:border-0">
                    <td className="px-3 py-2">{row.name}</td>
                    <td className="px-3 py-2">{row.departmentName ?? '-'}</td>
                    <td className="px-3 py-2">{row.daysPresent}</td>
                    <td className="px-3 py-2">{row.lateCount}</td>
                    <td className="px-3 py-2">{row.earlyLeaveCount}</td>
                    <td className="px-3 py-2">{row.leaveDays}</td>
                    <td className="px-3 py-2">{`${row.totalHours} h`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </section>
  );
}
