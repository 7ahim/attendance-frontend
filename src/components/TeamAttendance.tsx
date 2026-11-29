'use client';

import { useState } from 'react';
import { useApiData } from '@/hooks/useApiData';
import { api } from '@/lib/api';
import { daysAgoLocal, todayLocal } from '@/lib/format';
import { AttendanceTable } from './AttendanceTable';
import { Pagination } from './Pagination';
import { PeoplePicker, type PeopleSelection } from './PeoplePicker';

const PAGE_SIZE = 20;

// The backend limits what a manager can see to their own department, whatever we ask for.
export function TeamAttendance() {
  const [from, setFrom] = useState(daysAgoLocal(7));
  const [to, setTo] = useState(todayLocal());
  const [people, setPeople] = useState<PeopleSelection>({ departmentId: '', userId: '' });
  const [page, setPage] = useState(1);

  const rangeError = from && to && from > to ? '"From" must not be after "To".' : null;

  const { data, error, loading, reload } = useApiData(
    async () => {
      if (rangeError) return null; // do not bother the backend with an impossible range
      return api.teamAttendance({
        from,
        to,
        departmentId: people.departmentId,
        userId: people.userId,
        page,
        limit: PAGE_SIZE,
      });
    },
    `${from}|${to}|${people.departmentId}|${people.userId}|${page}`,
  );

  return (
    <section aria-labelledby="team-heading">
      <h2 id="team-heading" className="sr-only">
        Team attendance records
      </h2>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="team-from" className="block text-sm">
            From
          </label>
          <input
            id="team-from"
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
          <label htmlFor="team-to" className="block text-sm">
            To
          </label>
          <input
            id="team-to"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            className="rounded border border-slate-300 px-2 py-1"
          />
        </div>
        <PeoplePicker
          value={people}
          onChange={(next) => {
            setPeople(next);
            setPage(1);
          }}
        />
      </div>

      <div className="mt-4">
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
            Loading team attendance...
          </p>
        ) : data && data.data.length === 0 ? (
          <p className="rounded bg-white p-4 text-slate-600 shadow">
            No attendance records for these filters.
          </p>
        ) : data ? (
          <>
            <AttendanceTable rows={data.data} showEmployee />
            <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />
          </>
        ) : null}
      </div>
    </section>
  );
}
