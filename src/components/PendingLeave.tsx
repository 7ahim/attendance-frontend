'use client';

import { useState } from 'react';
import { useApiData } from '@/hooks/useApiData';
import { api, ApiError, errorMessage } from '@/lib/api';
import type { LeaveListItem } from '@/lib/types';
import { useAuth } from './AuthProvider';
import { LeaveTable } from './LeaveTable';
import { Pagination } from './Pagination';
import { SectionLoader } from './Loader';

const PAGE_SIZE = 20;

// The backend decides who may review what and only sends requests the viewer can act on:
// a manager gets the employees of their own department, an admin gets the managers.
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
          className="btn btn-success btn-sm"
        >
          Approve
        </button>
        <button
          type="button"
          aria-label={`Reject request from ${row.userName}`}
          disabled={busyId !== null}
          onClick={() => review(row.id, 'reject')}
          className="btn btn-danger btn-sm"
        >
          Reject
        </button>
      </div>
    );
  }

  return (
    <section aria-labelledby="pending-heading" className="space-y-3">
      <h2 id="pending-heading" className="sr-only">
        Pending leave requests
      </h2>

      {actionError && (
        <p role="alert" className="alert alert-error">
          {actionError}
        </p>
      )}

      {error ? (
        <div role="alert" className="alert alert-error">
          <p>{error}</p>
          <button type="button" onClick={reload} className="btn btn-danger btn-sm mt-3">
            Try again
          </button>
        </div>
      ) : loading && !data ? (
        <SectionLoader label="Loading leave requests..." />
      ) : data && data.data.length === 0 ? (
        <p className="empty-state">No pending leave requests.</p>
      ) : data ? (
        <>
          <LeaveTable rows={data.data} showEmployee actions={renderActions} />
          <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
        </>
      ) : null}
    </section>
  );
}