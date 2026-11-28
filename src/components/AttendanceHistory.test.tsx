import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '@/lib/api';
import { attendanceRow, pageOf } from '@/test/fixtures';
import { AttendanceHistory } from './AttendanceHistory';

const { auth } = vi.hoisted(() => ({ auth: { expireSession: vi.fn() } }));

vi.mock('./AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, api: { myAttendance: vi.fn() } };
});

beforeEach(() => {
  vi.resetAllMocks();
});

describe('AttendanceHistory', () => {
  it('shows a loading message, then the table with badges', async () => {
    vi.mocked(api.myAttendance).mockResolvedValue(pageOf([attendanceRow({ isLate: true })]));
    render(<AttendanceHistory />);

    expect(screen.getByRole('status')).toHaveTextContent(/loading/i);
    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Late')).toBeInTheDocument();
  });

  it('shows an empty state when there are no records', async () => {
    vi.mocked(api.myAttendance).mockResolvedValue(pageOf([]));
    render(<AttendanceHistory />);

    expect(await screen.findByText(/no attendance records/i)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows an error and can try again', async () => {
    vi.mocked(api.myAttendance)
      .mockRejectedValueOnce(new ApiError(500, 'Internal server error'))
      .mockResolvedValueOnce(pageOf([attendanceRow()]));
    render(<AttendanceHistory />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error');
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('asks the backend again with the new date when the filter changes', async () => {
    vi.mocked(api.myAttendance).mockResolvedValue(pageOf([attendanceRow()]));
    render(<AttendanceHistory />);
    await screen.findByRole('table');

    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-01-01' } });

    await waitFor(() =>
      expect(api.myAttendance).toHaveBeenLastCalledWith(
        expect.objectContaining({ from: '2026-01-01', page: 1 }),
      ),
    );
  });

  it('does not call the backend when "from" is after "to"', async () => {
    vi.mocked(api.myAttendance).mockResolvedValue(pageOf([attendanceRow()]));
    render(<AttendanceHistory />);
    await screen.findByRole('table');

    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2999-01-01' } });

    expect(await screen.findByRole('alert')).toHaveTextContent(/must not be after/i);
    expect(api.myAttendance).toHaveBeenCalledTimes(1); // only the first load
  });
});
