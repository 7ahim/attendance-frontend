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
    <section aria-labelledby="history-heading" className="mt-6">
      <h2 id="history-heading" className="font-semibold">
        My attendance history
      </h2>

      <div className="mt-2 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="history-from" className="block text-sm">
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
            className="rounded border border-slate-300 px-2 py-1"
          />
        </div>
        <div>
          <label htmlFor="history-to" className="block text-sm">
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
            className="rounded border border-slate-300 px-2 py-1"
          />
        </div>
      </div>

      <div className="mt-3">
        {rangeError ? (
          <p role="alert" className="text-sm text-red-700">
            {rangeError}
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
            Loading history...
          </p>
        ) : data && data.data.length === 0 ? (
          <p className="rounded bg-white p-4 text-slate-600 shadow">
            No attendance records for this period.
          </p>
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
