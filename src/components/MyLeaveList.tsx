'use client';

import { useState } from 'react';
import { useApiData } from '@/hooks/useApiData';
import { api } from '@/lib/api';
import type { LeaveStatus } from '@/lib/types';
import { LeaveTable } from './LeaveTable';
import { Pagination } from './Pagination';

const PAGE_SIZE = 20;

// refreshKey changes after a new request is submitted, which makes this list load again.
export function MyLeaveList({ refreshKey = 0 }: { refreshKey?: number }) {
  const [status, setStatus] = useState<LeaveStatus | ''>('');
  const [page, setPage] = useState(1);

  const { data, error, loading, reload } = useApiData(
    () => api.myLeave({ status: status || undefined, page, limit: PAGE_SIZE }),
    `${status}|${page}|${refreshKey}`,
  );

  return (
    <section aria-labelledby="my-leave-heading" className="mt-6">
      <h2 id="my-leave-heading" className="font-semibold">
        My leave requests
      </h2>

      <div className="mt-2">
        <label htmlFor="leave-status" className="block text-sm">
          Status
        </label>
        <select
          id="leave-status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as LeaveStatus | '');
            setPage(1);
          }}
          className="rounded border border-slate-300 px-2 py-1"
        >
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="mt-3">
        {error ? (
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
            Loading leave requests...
          </p>
        ) : data && data.data.length === 0 ? (
          <p className="rounded bg-white p-4 text-slate-600 shadow">
            {status ? 'No requests with this status.' : 'You have not requested any leave yet.'}
          </p>
        ) : data ? (
          <>
            <LeaveTable rows={data.data} />
            <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
          </>
        ) : null}
      </div>
    </section>
  );
}
