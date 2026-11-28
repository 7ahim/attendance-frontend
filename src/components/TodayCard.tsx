'use client';

import { useState } from 'react';
import { useApiData } from '@/hooks/useApiData';
import { api, ApiError, errorMessage } from '@/lib/api';
import { formatDate, formatMinutes, formatTime, todayLocal } from '@/lib/format';
import { useAuth } from './AuthProvider';
import { Badge } from './Badge';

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
    );
  }

  if (loading && !data) {
    return (
      <p role="status" className="text-slate-600">
        Loading today&apos;s status...
      </p>
    );
  }

  const disabled = busy || loading;

  return (
    <section aria-labelledby="today-heading" className="rounded-lg bg-white p-4 shadow">
      <h2 id="today-heading" className="font-semibold">
        Today, {formatDate(today)}
      </h2>

      <div className="mt-2 space-x-2">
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

      {actionError && (
        <p role="alert" className="mt-3 rounded border border-red-200 bg-red-50 p-2 text-sm text-red-800">
          {actionError}
        </p>
      )}

      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={() => act('check-in')}
          disabled={disabled || record !== null}
          className="rounded bg-green-700 px-4 py-2 text-white hover:bg-green-800 disabled:opacity-50"
        >
          Check in
        </button>
        <button
          type="button"
          onClick={() => act('check-out')}
          disabled={disabled || !checkedIn || checkedOut}
          className="rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700 disabled:opacity-50"
        >
          Check out
        </button>
      </div>
    </section>
  );
}
