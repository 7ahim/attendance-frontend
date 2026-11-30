'use client';

import { useApiData } from '@/hooks/useApiData';
import { api } from '@/lib/api';
import type { Department, DepartmentMember } from '@/lib/types';
import { useAuth } from './AuthProvider';

// '' means "all"
export interface PeopleSelection {
  departmentId: string;
  userId: string;
}

interface PeoplePickerProps {
  value: PeopleSelection;
  onChange: (value: PeopleSelection) => void;
}

// Filter dropdowns for the team pages.
// - Admin: picks a department first, then optionally one employee of it.
// - Manager: no department dropdown. The backend only ever returns their own department anyway,
//   so we just list the people of that department.
// The wrapper uses "contents", so its dropdowns line up in the toolbar of the page that uses it.
export function PeoplePicker({ value, onChange }: PeoplePickerProps) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const departmentId = isAdmin ? value.departmentId : (user?.departmentId ?? '');

  const departments = useApiData(
    async (): Promise<{ data: Department[] }> => (isAdmin ? api.departments() : { data: [] }),
    `departments|${isAdmin}`,
  );
  const members = useApiData(
    async (): Promise<{ data: DepartmentMember[] }> =>
      departmentId ? api.departmentUsers(departmentId) : { data: [] },
    `members|${departmentId}`,
  );

  return (
    <div className="contents">
      {isAdmin && (
        <div>
          <label htmlFor="people-department" className="label">
            Department
          </label>
          <select
            id="people-department"
            value={value.departmentId}
            onChange={(e) => onChange({ departmentId: e.target.value, userId: '' })}
            className="field field-wide"
          >
            <option value="">All departments</option>
            {departments.data?.data.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor="people-user" className="label">
          Employee
        </label>
        <select
          id="people-user"
          value={value.userId}
          disabled={!departmentId}
          onChange={(e) => onChange({ ...value, userId: e.target.value })}
          className="field field-wide disabled:opacity-50"
        >
          <option value="">All employees</option>
          {members.data?.data.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
              {member.isActive ? '' : ' (inactive)'}
            </option>
          ))}
        </select>
      </div>

      {isAdmin && !departmentId && (
        <p className="text-sm text-slate-500 sm:pb-2">Choose a department to pick one employee.</p>
      )}
      {departments.error && <p className="field-error pb-2">{departments.error}</p>}
      {members.error && <p className="field-error pb-2">{members.error}</p>}
    </div>
  );
}