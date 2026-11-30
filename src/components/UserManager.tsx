'use client';

import { useState, type FormEvent } from 'react';
import { useApiData } from '@/hooks/useApiData';
import { api, ApiError, errorMessage } from '@/lib/api';
import type { ManagedUser, Role } from '@/lib/types';
import { useAuth } from './AuthProvider';
import { Badge, type BadgeTone } from './Badge';
import { SectionLoader } from './Loader';
import { Pagination } from './Pagination';

const PAGE_SIZE = 20;
const ROLE_TONE: Record<Role, BadgeTone> = { admin: 'blue', manager: 'amber', employee: 'slate' };

const FIELDS = ['name', 'email', 'password', 'role', 'departmentId'] as const;
type Field = (typeof FIELDS)[number];
type FieldErrors = Partial<Record<Field, string>>;

function isField(path: string): path is Field {
  return (FIELDS as readonly string[]).includes(path);
}

// Admin-only screen: add accounts and remove them. The backend enforces everything;
// the checks here are only for quick feedback.
export function UserManager() {
  const { user: me, expireSession } = useAuth();
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const users = useApiData(() => api.users({ page, limit: PAGE_SIZE }), `users|${page}`);
  const departments = useApiData(() => api.departments(), 'departments');

  // ---- create form ----
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('employee');
  const [departmentId, setDepartmentId] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const needsDepartment = role !== 'admin';

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!name.trim()) errors.name = 'Name is required';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Enter a valid email address';
    if (password.length < 8) errors.password = 'Password must be at least 8 characters';
    else if (password.length > 72) errors.password = 'Password must be at most 72 characters';
    if (needsDepartment && !departmentId) errors.departmentId = 'Choose a department';
    return errors;
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setNotice(null);

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const { user } = await api.createUser({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        departmentId: needsDepartment ? departmentId : null,
      });
      setName('');
      setEmail('');
      setPassword('');
      setRole('employee');
      setDepartmentId('');
      setNotice(`Account created for ${user.name}.`);
      if (page === 1) users.reload();
      else setPage(1);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        expireSession();
        return;
      }
      const mapped: FieldErrors = {};
      if (err instanceof ApiError) {
        for (const detail of err.details) {
          if (isField(detail.path)) mapped[detail.path] ??= detail.message;
        }
      }
      if (Object.keys(mapped).length > 0) setFieldErrors(mapped);
      else setFormError(errorMessage(err)); // for example 409 "email already exists"
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(target: ManagedUser) {
    setBusyId(target.id);
    setActionError(null);
    setNotice(null);
    try {
      await api.deleteUser(target.id);
      setConfirmId(null);
      setNotice(`${target.name}'s account was deleted.`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        expireSession();
        return;
      }
      setActionError(errorMessage(err));
      setConfirmId(null);
    } finally {
      setBusyId(null);
    }
    // Always re-read from the backend. If that was the last row of a later page, go back one page.
    if (users.data && users.data.data.length === 1 && page > 1) setPage(page - 1);
    else users.reload();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} noValidate className="card max-w-2xl space-y-5">
        <h2 className="section-title">Add a user</h2>

        {formError && (
          <p role="alert" className="alert alert-error">
            {formError}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="user-name" className="label">
              Name
            </label>
            <input
              id="user-name"
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={fieldErrors.name ? true : undefined}
              className="field"
            />
            {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
          </div>

          <div>
            <label htmlFor="user-email" className="label">
              Email
            </label>
            <input
              id="user-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={fieldErrors.email ? true : undefined}
              className="field"
            />
            {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
          </div>

          <div>
            <label htmlFor="user-password" className="label">
              Temporary password
            </label>
            <input
              id="user-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={fieldErrors.password ? true : undefined}
              className="field"
            />
            {fieldErrors.password && <p className="field-error">{fieldErrors.password}</p>}
          </div>

          <div>
            <label htmlFor="user-role" className="label">
              Role
            </label>
            <select
              id="user-role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="field"
            >
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {needsDepartment && (
            <div>
              <label htmlFor="user-department" className="label">
                Department
              </label>
              <select
                id="user-department"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                aria-invalid={fieldErrors.departmentId ? true : undefined}
                className="field"
              >
                <option value="">Choose a department</option>
                {departments.data?.data.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
              {fieldErrors.departmentId && <p className="field-error">{fieldErrors.departmentId}</p>}
              {departments.error && <p className="field-error">{departments.error}</p>}
            </div>
          )}
        </div>

        <button type="submit" disabled={submitting} className="btn btn-primary w-full sm:w-auto">
          {submitting ? 'Creating...' : 'Create account'}
        </button>
      </form>

      <section aria-labelledby="users-heading" className="space-y-3">
        <h2 id="users-heading" className="section-title">
          All users
        </h2>

        {notice && (
          <p role="status" className="alert alert-success">
            {notice}
          </p>
        )}
        {actionError && (
          <p role="alert" className="alert alert-error">
            {actionError}
          </p>
        )}

        {users.error ? (
          <div role="alert" className="alert alert-error">
            <p>{users.error}</p>
            <button type="button" onClick={users.reload} className="btn btn-danger btn-sm mt-3">
              Try again
            </button>
          </div>
        ) : users.loading && !users.data ? (
          <SectionLoader label="Loading users..." />
        ) : users.data && users.data.data.length === 0 ? (
          <p className="empty-state">No users yet.</p>
        ) : users.data ? (
          <>
            <div className="table-wrap">
              <table className="data-table data-table-stack">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Department</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.data.data.map((row) => (
                    <tr key={row.id}>
                      <td data-label="Name" className="font-medium text-slate-900">{row.name}</td>
                      <td data-label="Email" className="break-all">{row.email}</td>
                      <td data-label="Role">
                        <Badge tone={ROLE_TONE[row.role]}>
                          <span className="capitalize">{row.role}</span>
                        </Badge>
                      </td>
                      <td data-label="Department">{row.departmentName ?? '-'}</td>
                      <td data-label="Actions">
                        {row.id === me?.id ? (
                          <span className="text-slate-500">You</span>
                        ) : confirmId === row.id ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              aria-label={`Confirm delete ${row.name}`}
                              disabled={busyId !== null}
                              onClick={() => handleDelete(row)}
                              className="btn btn-danger btn-sm"
                            >
                              {busyId === row.id ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => setConfirmId(null)}
                              className="btn btn-secondary btn-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete ${row.name}`}
                            disabled={busyId !== null}
                            onClick={() => setConfirmId(row.id)}
                            className="btn btn-danger btn-sm"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={users.data.page}
              limit={users.data.limit}
              total={users.data.total}
              onPageChange={setPage}
            />
          </>
        ) : null}
      </section>
    </div>
  );
}