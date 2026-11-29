import type { AttendanceListItem, LeaveListItem, Paginated } from '@/lib/types';

// Test data builders, shared by the component tests.
export function attendanceRow(overrides: Partial<AttendanceListItem> = {}): AttendanceListItem {
  return {
    id: 'a1',
    userId: 'u1',
    workDate: '2026-03-05',
    status: 'present',
    checkInAt: '2026-03-05T04:00:00.000Z',
    checkOutAt: null,
    isLate: false,
    leftEarly: false,
    workedMinutes: null,
    userName: 'Eva',
    departmentId: null,
    departmentName: null,
    ...overrides,
  };
}

export function leaveRow(overrides: Partial<LeaveListItem> = {}): LeaveListItem {
  return {
    id: 'l1',
    userId: 'u1',
    startDate: '2026-03-10',
    endDate: '2026-03-12',
    reason: 'Family event',
    status: 'pending',
    reviewedBy: null,
    reviewedAt: null,
    createdAt: '2026-03-01T05:00:00.000Z',
    userName: 'Eva',
    departmentId: null,
    departmentName: null,
    ...overrides,
  };
}

export function pageOf<T>(
  data: T[],
  extra: Partial<Omit<Paginated<T>, 'data'>> = {},
): Paginated<T> {
  return { data, page: 1, limit: 20, total: data.length, ...extra };
}