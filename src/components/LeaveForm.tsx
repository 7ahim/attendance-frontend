'use client';

import { useState, type FormEvent } from 'react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { todayLocal } from '@/lib/format';
import { leaveSchema } from '@/lib/leaveSchema';
import { useAuth } from './AuthProvider';

const FIELDS = ['startDate', 'endDate', 'reason'] as const;
type Field = (typeof FIELDS)[number];
type FieldErrors = Partial<Record<Field, string>>;

function isField(path: string): path is Field {
  return (FIELDS as readonly string[]).includes(path);
}

export function LeaveForm({ onCreated }: { onCreated?: () => void }) {
  const { expireSession } = useAuth();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccess(false);

    const parsed = leaveSchema.safeParse({ startDate, endDate, reason });
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        startDate: errors.startDate?.[0],
        endDate: errors.endDate?.[0],
        reason: errors.reason?.[0],
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await api.createLeave(parsed.data);
      setStartDate('');
      setEndDate('');
      setReason('');
      setSuccess(true);
      onCreated?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        expireSession();
        return;
      }
      // The backend validates too: show its per-field messages under the right field.
      const mapped: FieldErrors = {};
      if (err instanceof ApiError) {
        for (const detail of err.details) {
          if (isField(detail.path)) mapped[detail.path] ??= detail.message;
        }
      }
      if (Object.keys(mapped).length > 0) setFieldErrors(mapped);
      else setFormError(errorMessage(err)); // for example 409 "overlapping request"
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card max-w-2xl space-y-5">
      <h2 className="section-title">Request leave</h2>

      {success && (
        <p role="status" className="alert alert-success">
          Leave request submitted. It is waiting for approval.
        </p>
      )}
      {formError && (
        <p role="alert" className="alert alert-error">
          {formError}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="leave-start" className="label">
            Start date
          </label>
          <input
            id="leave-start"
            type="date"
            min={todayLocal()}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-invalid={fieldErrors.startDate ? true : undefined}
            aria-describedby={fieldErrors.startDate ? 'leave-start-error' : undefined}
            className="field"
          />
          {fieldErrors.startDate && (
            <p id="leave-start-error" className="field-error">
              {fieldErrors.startDate}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="leave-end" className="label">
            End date
          </label>
          <input
            id="leave-end"
            type="date"
            min={startDate || todayLocal()}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-invalid={fieldErrors.endDate ? true : undefined}
            aria-describedby={fieldErrors.endDate ? 'leave-end-error' : undefined}
            className="field"
          />
          {fieldErrors.endDate && (
            <p id="leave-end-error" className="field-error">
              {fieldErrors.endDate}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="leave-reason" className="label">
          Reason
        </label>
        <textarea
          id="leave-reason"
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          aria-invalid={fieldErrors.reason ? true : undefined}
          aria-describedby={fieldErrors.reason ? 'leave-reason-error' : undefined}
          className="field"
        />
        {fieldErrors.reason && (
          <p id="leave-reason-error" className="field-error">
            {fieldErrors.reason}
          </p>
        )}
      </div>

      <button type="submit" disabled={submitting} className="btn btn-primary w-full sm:w-auto">
        {submitting ? 'Submitting...' : 'Submit request'}
      </button>
    </form>
  );
}