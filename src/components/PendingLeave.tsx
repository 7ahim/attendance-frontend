'use client';

import { useState } from 'react';
import { useApiData } from '@/hooks/useApiData';
import { api, ApiError, errorMessage } from '@/lib/api';
import type { LeaveListItem } from '@/lib/types';
import { useAuth } from './AuthProvider';
import { LeaveTable } from './LeaveTable';
import { Pagination } from './Pagination';

const PAGE_SIZE = 20;

// The backend decides who may review what: nobody can review their own request, and a
// manager can only review employees of their own department (403 otherwise).
export function PendingLeave() {
  const { user, expireSession } = useAuth();
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, error, loading, reload } = useApiData(
    () => api.teamLeave({ status: 'pending', page, limit: PAGE_SIZE }),
    `pending|${page}`,
  );

  async function review(id: string, decision: 'approve' | 'reject') {
    setBusyId(id);
    setActionError(null);
    try {
      await (decision === 'approve' ? api.approveLeave(id) : api.rejectLeave(id));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        expireSession();
        return;
      }
      setActionError(errorMessage(err)); // for example 409 "already approved"
    } finally {
      setBusyId(null);
    }
    // Always re-read the list from the backend. If this was the last row of a later page, go back one page.
    if (data && data.data.length === 1 && page > 1) setPage(page - 1);
    else reload();
  }

  function renderActions(row: LeaveListItem) {
    if (row.userId === user?.id) {
      return <span className="text-slate-500">Your own request</span>;
    }
    return (
      <div className="flex gap-2">
        <button
          type="button"
          aria-label={`Approve request from ${row.userName}`}
          disabled={busyId !== null}
          onClick={() => review(row.id, 'approve')}
          className="rounded bg-green-700 px-3 py-1 text-white hover:bg-green-800 disabled:opacity-50"
        >
          Approve
        </button>
        <button
          type="button"
          aria-label={`Reject request from ${row.userName}`}
          disabled={busyId !== null}
          onClick={() => review(row.id, 'reject')}
          className="rounded bg-red-700 px-3 py-1 text-white hover:bg-red-800 disabled:opacity-50"
        >
          Reject
        </button>
      </div>
    );
  }

  return (
    <section aria-labelledby="pending-heading">
      <h2 id="pending-heading" className="sr-only">
        Pending leave requests
      </h2>

      {actionError && (
        <p role="alert" className="mb-3 rounded border border-red-200 bg-red-50 p-2 text-sm text-red-800">
          {actionError}
        </p>
      )}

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
        <p className="rounded bg-white p-4 text-slate-600 shadow">No pending leave requests.</p>
      ) : data ? (
        <>
          <LeaveTable rows={data.data} showEmployee actions={renderActions} />
          <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
        </>
      ) : null}
    </section>
  );
}
