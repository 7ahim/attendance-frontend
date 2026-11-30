'use client';

import { useState } from 'react';
import { useApiData } from '@/hooks/useApiData';
import { api } from '@/lib/api';
import { daysAgoLocal, todayLocal } from '@/lib/format';
import { AttendanceTable } from './AttendanceTable';
import { Pagination } from './Pagination';

const PAGE_SIZE = 20;

// refreshKey changes after a check in/out, which makes this list load again.
export function AttendanceHistory({ refreshKey = 0 }: { refreshKey?: number }) {
  const [from, setFrom] = useState(daysAgoLocal(30));
  const [to, setTo] = useState(todayLocal());
  const [page, setPage] = useState(1);

  const rangeError = from && to && from > to ? '"From" must not be after "To".' : null;

  const { data, error, loading, reload } = useApiData(async () => {
    if (rangeError) return null; // do not bother the backend with an impossible range
    return api.myAttendance({ from, to, page, limit: PAGE_SIZE });
  }, `${from}|${to}|${page}|${refreshKey}`);

  return (
    <section aria-labelledby="history-heading" className="space-y-3">
      <h2 id="history-heading" className="section-title">
        My attendance history
      </h2>

      <div className="toolbar">
        <div>
          <label htmlFor="history-from" className="label">
            From
          </label>
          <input
            id="history-from"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            className="field w-44"
          />
        </div>
        <div>
          <label htmlFor="history-to" className="label">
            To
          </label>
          <input
            id="history-to"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            className="field w-44"
          />
        </div>
      </div>

      <div>
        {rangeError ? (
          <p role="alert" className="field-error">
            {rangeError}
          </p>
        ) : error ? (
          <div role="alert" className="alert alert-error">
            <p>{error}</p>
            <button type="button" onClick={reload} className="btn btn-danger btn-sm mt-3">
              Try again
            </button>
          </div>
        ) : loading && !data ? (
          <p role="status" className="text-slate-500">
            Loading history...
          </p>
        ) : data && data.data.length === 0 ? (
          <p className="empty-state">No attendance records for this period.</p>
        ) : data ? (
          <>
            <AttendanceTable rows={data.data} />
            <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
          </>
        ) : null}
      </div>
    </section>
  );
}