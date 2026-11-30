'use client';

import { useState } from 'react';
import { useApiData } from '@/hooks/useApiData';
import { api, ApiError, errorMessage } from '@/lib/api';
import { saveBlob } from '@/lib/download';
import { currentMonthLocal } from '@/lib/format';
import { useAuth } from './AuthProvider';
import { PeoplePicker, type PeopleSelection } from './PeoplePicker';
import { ReportSummary } from './ReportSummary';
import { SectionLoader } from './Loader';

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
    <section aria-labelledby="report-heading" className="space-y-4">
      <h2 id="report-heading" className="sr-only">
        Monthly attendance summary
      </h2>

      <div className="toolbar">
        <div>
          <label htmlFor="report-month" className="label">
            Month
          </label>
          <input
            id="report-month"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="field"
          />
        </div>
        <PeoplePicker value={people} onChange={setPeople} />
        <button
          type="button"
          onClick={downloadCsv}
          disabled={downloading || monthError !== null}
          className="btn btn-primary w-full sm:ml-auto sm:w-auto"
        >
          {downloading ? 'Downloading...' : 'Download CSV'}
        </button>
      </div>

      {downloadError && (
        <p role="alert" className="alert alert-error">
          {downloadError}
        </p>
      )}

      <div>
        {monthError ? (
          <p role="alert" className="field-error">
            {monthError}
          </p>
        ) : error ? (
          <div role="alert" className="alert alert-error">
            <p>{error}</p>
            <button type="button" onClick={reload} className="btn btn-danger btn-sm mt-3">
              Try again
            </button>
          </div>
        ) : loading && !data ? (
          <SectionLoader label="Loading report..." />
        ) : data && data.data.length === 0 ? (
          <p className="empty-state">No data for this selection.</p>
        ) : data ? (
          <div className="space-y-4">
            <ReportSummary rows={data.data} />
            <div className="table-wrap">
              <table className="data-table data-table-stack">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Days present</th>
                    <th>Late</th>
                    <th>Left early</th>
                    <th>Leave days</th>
                    <th>Total hours</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((row) => (
                    <tr key={row.userId}>
                      <td data-label="Employee" className="font-medium text-slate-900">{row.name}</td>
                      <td data-label="Department">{row.departmentName ?? '-'}</td>
                      <td data-label="Days present" className="tabular-nums">{row.daysPresent}</td>
                      <td data-label="Late" className="tabular-nums">{row.lateCount}</td>
                      <td data-label="Left early" className="tabular-nums">{row.earlyLeaveCount}</td>
                      <td data-label="Leave days" className="tabular-nums">{row.leaveDays}</td>
                      <td data-label="Total hours" className="tabular-nums">{`${row.totalHours} h`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}