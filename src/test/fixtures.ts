import type { AttendanceListItem, Paginated } from '@/lib/types';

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

export function pageOf<T>(
  data: T[],
  extra: Partial<Omit<Paginated<T>, 'data'>> = {},
): Paginated<T> {
  return { data, page: 1, limit: 20, total: data.length, ...extra };
}