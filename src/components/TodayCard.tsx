'use client';

import { useState } from 'react';
import { useApiData } from '@/hooks/useApiData';
import { api, ApiError, errorMessage } from '@/lib/api';
import { formatDate, formatMinutes, formatTime, todayLocal } from '@/lib/format';
import { useAuth } from './AuthProvider';
import { Badge } from './Badge';
import { SectionLoader } from './Loader';

interface TodayCardProps {
  onChanged?: () => void; // called after a successful check in/out so the history can refresh
}

// "Today" here is the browser's date. The backend decides the real working day and time
// (office time zone, server clock), so a wrong guess can never record the wrong time.
export function TodayCard({ onChanged }: TodayCardProps) {
  const today = todayLocal();
  const { expireSession } = useAuth();
  const { data, error, loading, reload } = useApiData(
    () => api.myAttendance({ from: today, to: today }),
    today,
  );
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const record = data?.data[0] ?? null;
  const onLeave = record?.status === 'on_leave';
  const checkedIn = record !== null && !onLeave;
  const checkedOut = checkedIn && record.checkOutAt !== null;

  async function act(action: 'check-in' | 'check-out') {
    setBusy(true);
    setActionError(null);
    try {
      await (action === 'check-in' ? api.checkIn() : api.checkOut());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        expireSession();
        return;
      }
      setActionError(errorMessage(err)); // for example 409 "Already checked in today"
    } finally {
      setBusy(false);
    }
    reload(); // always re-read the truth from the backend
    onChanged?.();
  }

  if (error) {
    return (
      <div role="alert" className="alert alert-error">
        <p>{error}</p>
        <button type="button" onClick={reload} className="btn btn-danger btn-sm mt-3">
          Try again
        </button>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <SectionLoader label="Loading today's status..." />
    );
  }

  const disabled = busy || loading;

  return (
    <section aria-labelledby="today-heading" className="card">
      {/* Title and status on the left, actions on the right. On a phone they stack. */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="icon-tile">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
          </span>
          <div>
            <h2 id="today-heading" className="section-title">
              Today, {formatDate(today)}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
              {onLeave && <span>You are on approved leave today.</span>}
              {!record && <span>You have not checked in yet.</span>}
              {checkedIn && !checkedOut && <span>Checked in at {formatTime(record.checkInAt)}.</span>}
              {checkedIn && checkedOut && (
                <span>
                  Checked in at {formatTime(record.checkInAt)}, out at {formatTime(record.checkOutAt)} (
                  {formatMinutes(record.workedMinutes)}).
                </span>
              )}
              {checkedIn && record.isLate && <Badge tone="amber">Late</Badge>}
              {checkedIn && record.leftEarly && <Badge tone="orange">Left early</Badge>}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:flex">
          <button
            type="button"
            onClick={() => act('check-in')}
            disabled={disabled || record !== null}
            className="btn btn-primary"
          >
            Check in
          </button>
          <button
            type="button"
            onClick={() => act('check-out')}
            disabled={disabled || !checkedIn || checkedOut}
            className="btn btn-secondary"
          >
            Check out
          </button>
        </div>
      </div>

      {/* The same facts as big numbers. A late clock-in or an early clock-out is orange. */}
      <dl className="metric-row mt-5 border-t pt-5">
        <div className="metric">
          <dt className="metric-label">Clock-in</dt>
          <dd className={`metric-value ${checkedIn && record.isLate ? 'text-orange-600' : ''}`}>
            {formatTime(record?.checkInAt ?? null)}
          </dd>
        </div>
        <div className="metric">
          <dt className="metric-label">Clock-out</dt>
          <dd className={`metric-value ${checkedIn && record.leftEarly ? 'text-orange-600' : ''}`}>
            {formatTime(record?.checkOutAt ?? null)}
          </dd>
        </div>
        <div className="metric">
          <dt className="metric-label">Worked</dt>
          <dd className="metric-value">{formatMinutes(record?.workedMinutes ?? null)}</dd>
        </div>
      </dl>

      {actionError && (
        <p role="alert" className="alert alert-error mt-4">
          {actionError}
        </p>
      )}
    </section>
  );
}