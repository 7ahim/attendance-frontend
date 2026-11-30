// Shapes of the data returned by the backend (attendance-backend). Dates are ISO strings.

export type Role = 'admin' | 'manager' | 'employee';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string | null;
}

// Every list endpoint answers with this wrapper.
export interface Paginated<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

// ---------- attendance ----------

export type AttendanceStatus = 'present' | 'on_leave';

// Returned by check-in / check-out.
export interface AttendanceRecord {
  id: string | null; // null on "on_leave" rows: there is no attendance record that day
  userId: string;
  workDate: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkInAt: string | null;
  checkOutAt: string | null;
  isLate: boolean;
  leftEarly: boolean;
  workedMinutes: number | null;
}

// Returned by GET /attendance/me and GET /attendance (adds who and where).
export interface AttendanceListItem extends AttendanceRecord {
  userName: string;
  departmentId: string | null;
  departmentName: string | null;
}

export interface AttendanceQuery {
  from?: string; // YYYY-MM-DD
  to?: string;
  userId?: string; // team endpoint only
  departmentId?: string; // team endpoint only (admin)
  page?: number;
  limit?: number;
}

// ---------- leave ----------

export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export interface LeaveRequest {
  id: string;
  userId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  reason: string;
  status: LeaveStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface LeaveListItem extends LeaveRequest {
  userName: string;
  departmentId: string | null;
  departmentName: string | null;
}

export interface NewLeaveRequest {
  startDate: string;
  endDate: string;
  reason: string;
}

export interface LeaveQuery {
  status?: LeaveStatus;
  userId?: string; // team endpoint only
  departmentId?: string; // team endpoint only (admin)
  page?: number;
  limit?: number;
}

// ---------- reports ----------

export interface MonthlyReportRow {
  userId: string;
  name: string;
  email: string;
  departmentName: string | null;
  daysPresent: number;
  lateCount: number;
  earlyLeaveCount: number;
  leaveDays: number;
  totalMinutes: number;
  totalHours: number;
}

export interface MonthlyReport {
  month: string; // YYYY-MM
  data: MonthlyReportRow[];
}

export interface ReportQuery {
  month: string; // YYYY-MM (required)
  userId?: string;
  departmentId?: string;
}

// ---------- departments (used to fill filter dropdowns) ----------

export interface Department {
  id: string;
  name: string;
  createdAt: string;
  memberCount?: number;
}

export interface DepartmentMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
}

// ---------- account management (admin only) ----------

// A row of GET /users.
export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string | null;
  departmentName: string | null;
  createdAt: string;
}

export interface NewUser {
  name: string;
  email: string;
  password: string;
  role: Role;
  departmentId?: string | null; // required for managers and employees, not allowed for admins
}

// ---------- errors ----------

// Backend validation errors (HTTP 400) list what is wrong per field.
export interface ValidationDetail {
  path: string;
  message: string;
}