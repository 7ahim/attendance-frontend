import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '@/lib/api';
import type { User } from '@/lib/types';
import { attendanceRow, pageOf } from '@/test/fixtures';
import { TeamAttendance } from './TeamAttendance';

const { auth } = vi.hoisted(() => ({
  auth: { user: null as User | null, expireSession: vi.fn() },
}));

vi.mock('./AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    api: { teamAttendance: vi.fn(), departments: vi.fn(), departmentUsers: vi.fn() },
  };
});

const manager: User = {
  id: 'm1',
  name: 'Mia',
  email: 'mia@example.com',
  role: 'manager',
  departmentId: 'd1',
};
const admin: User = { ...manager, id: 'a1', name: 'Ann', role: 'admin', departmentId: null };

beforeEach(() => {
  vi.resetAllMocks();
  auth.user = manager;
  vi.mocked(api.departments).mockResolvedValue({
    data: [{ id: 'd1', name: 'Engineering', createdAt: '2026-01-01T00:00:00.000Z' }],
  });
  vi.mocked(api.departmentUsers).mockResolvedValue({
    data: [{ id: 'u1', name: 'Eva Employee', email: 'eva@example.com', role: 'employee', isActive: true }],
  });
});

describe('TeamAttendance', () => {
  it('shows the team table with an employee column and filters by employee', async () => {
    vi.mocked(api.teamAttendance).mockResolvedValue(pageOf([attendanceRow({ userName: 'Eva Employee' })]));
    render(<TeamAttendance />);

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Eva Employee')).toBeInTheDocument();
    expect(screen.queryByLabelText('Department')).not.toBeInTheDocument(); // managers have no department filter
    expect(api.departmentUsers).toHaveBeenCalledWith('d1');
    expect(vi.mocked(api.teamAttendance).mock.calls[0]?.[0]?.departmentId).toBe('');

    await screen.findByRole('option', { name: 'Eva Employee' });
    fireEvent.change(screen.getByLabelText('Employee'), { target: { value: 'u1' } });

    await waitFor(() =>
      expect(api.teamAttendance).toHaveBeenLastCalledWith(
        expect.objectContaining({ userId: 'u1', page: 1 }),
      ),
    );
  });

  it('lets an admin pick a department before an employee', async () => {
    auth.user = admin;
    vi.mocked(api.teamAttendance).mockResolvedValue(pageOf([attendanceRow()]));
    render(<TeamAttendance />);

    await screen.findByRole('table');
    expect(screen.getByLabelText('Employee')).toBeDisabled();
    expect(api.departmentUsers).not.toHaveBeenCalled();

    await screen.findByRole('option', { name: 'Engineering' });
    fireEvent.change(screen.getByLabelText('Department'), { target: { value: 'd1' } });

    await waitFor(() => expect(api.departmentUsers).toHaveBeenCalledWith('d1'));
    await waitFor(() =>
      expect(api.teamAttendance).toHaveBeenLastCalledWith(
        expect.objectContaining({ departmentId: 'd1' }),
      ),
    );
    expect(screen.getByLabelText('Employee')).toBeEnabled();
  });

  it('shows an empty state', async () => {
    vi.mocked(api.teamAttendance).mockResolvedValue(pageOf([]));
    render(<TeamAttendance />);

    expect(await screen.findByText(/no attendance records/i)).toBeInTheDocument();
  });

  it('shows a friendly message when the backend answers 403', async () => {
    vi.mocked(api.teamAttendance).mockRejectedValue(new ApiError(403, 'Forbidden'));
    render(<TeamAttendance />);

    expect(await screen.findByRole('alert')).toHaveTextContent('You are not allowed to do this.');
  });

  it('shows an error and can try again', async () => {
    vi.mocked(api.teamAttendance)
      .mockRejectedValueOnce(new ApiError(500, 'Internal server error'))
      .mockResolvedValueOnce(pageOf([attendanceRow()]));
    render(<TeamAttendance />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error');
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('does not call the backend when "from" is after "to"', async () => {
    vi.mocked(api.teamAttendance).mockResolvedValue(pageOf([attendanceRow()]));
    render(<TeamAttendance />);
    await screen.findByRole('table');

    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2999-01-01' } });

    expect(await screen.findByRole('alert')).toHaveTextContent(/must not be after/i);
    expect(api.teamAttendance).toHaveBeenCalledTimes(1);
  });
});
