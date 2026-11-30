import type {
  AttendanceListItem,
  AttendanceQuery,
  AttendanceRecord,
  Department,
  DepartmentMember,
  LeaveListItem,
  LeaveQuery,
  LeaveRequest,
  ManagedUser,
  MonthlyReport,
  NewLeaveRequest,
  NewUser,
  Paginated,
  ReportQuery,
  User,
  ValidationDetail,
} from './types';

// Baked in at build time (see next.config.ts and the Dockerfile build arg).
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

// The one error type the whole app handles. status 0 means "could not reach the server".
export class ApiError extends Error {
  status: number;
  details: ValidationDetail[];

  constructor(status: number, message: string, details: ValidationDetail[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

type Query = object;

function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    // Empty filters are simply left out of the URL.
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const queryString = params.toString();
  return `${API_URL}${path}${queryString ? `?${queryString}` : ''}`;
}

interface SendOptions {
  query?: Query;
  body?: unknown;
}

// The single place that calls fetch. credentials: 'include' makes the browser send and
// accept the backend's httpOnly cookie. We never read or store the token ourselves.
async function send(method: string, path: string, options: SendOptions = {}): Promise<Response> {
  const hasBody = options.body !== undefined;
  try {
    return await fetch(buildUrl(path, options.query), {
      method,
      credentials: 'include',
      cache: 'no-store',
      headers: {
        ...(hasBody && { 'Content-Type': 'application/json' }),
        // CSRF protection: the backend requires this header on every request that changes data.
        // A page on another site cannot add it without passing our CORS rules.
        ...(!SAFE_METHODS.has(method) && { 'X-Requested-With': 'XMLHttpRequest' }),
      },
      body: hasBody ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    // fetch only throws when no response arrived at all (offline, CORS block, server down).
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }
}

// Backend errors look like { error: string } (validation errors add details: [...]).
async function toApiError(res: Response): Promise<ApiError> {
  let message = 'Something went wrong. Please try again.';
  let details: ValidationDetail[] = [];
  try {
    const data: unknown = await res.json();
    if (typeof data === 'object' && data !== null) {
      const body = data as { error?: unknown; details?: unknown };
      if (typeof body.error === 'string') message = body.error;
      if (Array.isArray(body.details)) details = body.details as ValidationDetail[];
    }
  } catch {
    // The body was not JSON (for example a proxy error page): keep the generic message.
  }
  return new ApiError(res.status, message, details);
}

async function request<T>(method: string, path: string, options: SendOptions = {}): Promise<T> {
  const res = await send(method, path, options);
  if (!res.ok) throw await toApiError(res);
  return (await res.json()) as T;
}

// For answers with no body (HTTP 204), such as DELETE.
async function requestNoContent(method: string, path: string): Promise<void> {
  const res = await send(method, path);
  if (!res.ok) throw await toApiError(res);
}

// Turns any error into text that is safe and friendly to show on screen.
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 403) return 'You are not allowed to do this.';
    if (err.status === 429) return 'Too many attempts. Please wait a few minutes and try again.';
    return err.message;
  }
  return 'Something went wrong. Please try again.';
}

// ---------- every backend call the app uses ----------

export const api = {
  // auth
  login: (email: string, password: string) =>
    request<{ user: User }>('POST', '/auth/login', { body: { email, password } }),
  logout: () => request<{ message: string }>('POST', '/auth/logout'),
  me: () => request<{ user: User }>('GET', '/auth/me'),

  // attendance (check-in / check-out take no body: the server decides the time)
  checkIn: () => request<{ attendance: AttendanceRecord }>('POST', '/attendance/check-in'),
  checkOut: () => request<{ attendance: AttendanceRecord }>('POST', '/attendance/check-out'),
  myAttendance: (query: AttendanceQuery = {}) =>
    request<Paginated<AttendanceListItem>>('GET', '/attendance/me', { query }),
  teamAttendance: (query: AttendanceQuery = {}) =>
    request<Paginated<AttendanceListItem>>('GET', '/attendance', { query }),

  // leave
  createLeave: (body: NewLeaveRequest) =>
    request<{ leaveRequest: LeaveRequest }>('POST', '/leave', { body }),
  myLeave: (query: LeaveQuery = {}) =>
    request<Paginated<LeaveListItem>>('GET', '/leave/me', { query }),
  teamLeave: (query: LeaveQuery = {}) =>
    request<Paginated<LeaveListItem>>('GET', '/leave', { query }),
  approveLeave: (id: string) =>
    request<{ leaveRequest: LeaveRequest }>('POST', `/leave/${id}/approve`),
  rejectLeave: (id: string) =>
    request<{ leaveRequest: LeaveRequest }>('POST', `/leave/${id}/reject`),

  // reports
  monthlyReport: (query: ReportQuery) => request<MonthlyReport>('GET', '/reports/monthly', { query }),
  // The CSV is built by the backend. We only fetch it (with the cookie) and hand back the file.
  monthlyReportCsv: async (query: ReportQuery): Promise<Blob> => {
    const res = await send('GET', '/reports/monthly/export', { query });
    if (!res.ok) throw await toApiError(res);
    return res.blob();
  },

  // accounts (admin only). "Delete" deactivates: history stays, the person can no longer log in.
  users: (query: { page?: number; limit?: number } = {}) =>
    request<Paginated<ManagedUser>>('GET', '/users', { query }),
  createUser: (body: NewUser) => request<{ user: ManagedUser }>('POST', '/users', { body }),
  deleteUser: (id: string) => requestNoContent('DELETE', `/users/${id}`),

  // departments (fill the filter dropdowns for managers/admins)
  departments: () => request<{ data: Department[] }>('GET', '/departments'),
  departmentUsers: (departmentId: string) =>
    request<{ data: DepartmentMember[] }>('GET', `/departments/${departmentId}/users`),
};