import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '@/lib/api';
import { attendanceRow, pageOf } from '@/test/fixtures';
import { TodayCard } from './TodayCard';

const { auth } = vi.hoisted(() => ({ auth: { expireSession: vi.fn() } }));

vi.mock('./AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, api: { myAttendance: vi.fn(), checkIn: vi.fn(), checkOut: vi.fn() } };
});

beforeEach(() => {
  vi.resetAllMocks();
});

const checkInButton = () => screen.getByRole('button', { name: 'Check in' });
const checkOutButton = () => screen.getByRole('button', { name: 'Check out' });

describe('TodayCard', () => {
  it('lets you check in when there is no record yet', async () => {
    vi.mocked(api.myAttendance).mockResolvedValue(pageOf([]));
    render(<TodayCard />);

    expect(await screen.findByText(/not checked in yet/i)).toBeInTheDocument();
    expect(checkInButton()).toBeEnabled();
    expect(checkOutButton()).toBeDisabled();
  });

  it('asks only for today, then re-reads the status after checking in', async () => {
    vi.mocked(api.myAttendance)
      .mockResolvedValueOnce(pageOf([]))
      .mockResolvedValueOnce(pageOf([attendanceRow()]));
    vi.mocked(api.checkIn).mockResolvedValue({ attendance: attendanceRow() });
    const onChanged = vi.fn();
    render(<TodayCard onChanged={onChanged} />);

    await screen.findByText(/not checked in yet/i);
    await userEvent.click(checkInButton());

    expect(await screen.findByText(/checked in at/i)).toBeInTheDocument();
    expect(api.checkIn).toHaveBeenCalledOnce();
    expect(onChanged).toHaveBeenCalledOnce();
    const query = vi.mocked(api.myAttendance).mock.calls[0]?.[0];
    expect(query?.from).toBe(query?.to);
  });

  it('lets you check out when you are checked in', async () => {
    vi.mocked(api.myAttendance).mockResolvedValue(pageOf([attendanceRow({ isLate: true })]));
    render(<TodayCard />);

    expect(await screen.findByText('Late')).toBeInTheDocument();
    expect(checkInButton()).toBeDisabled();
    expect(checkOutButton()).toBeEnabled();
  });

  it('disables both buttons on a day of approved leave', async () => {
    vi.mocked(api.myAttendance).mockResolvedValue(
      pageOf([attendanceRow({ id: null, status: 'on_leave', checkInAt: null })]),
    );
    render(<TodayCard />);

    expect(await screen.findByText(/approved leave/i)).toBeInTheDocument();
    expect(checkInButton()).toBeDisabled();
    expect(checkOutButton()).toBeDisabled();
  });

  it('shows the backend message when the action is refused', async () => {
    vi.mocked(api.myAttendance).mockResolvedValue(pageOf([]));
    vi.mocked(api.checkIn).mockRejectedValue(new ApiError(409, 'Already checked in today'));
    render(<TodayCard />);

    await screen.findByText(/not checked in yet/i);
    await userEvent.click(checkInButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('Already checked in today');
  });

  it('logs the user out locally when an action answers 401', async () => {
    vi.mocked(api.myAttendance).mockResolvedValue(pageOf([]));
    vi.mocked(api.checkIn).mockRejectedValue(new ApiError(401, 'Unauthorized'));
    render(<TodayCard />);

    await screen.findByText(/not checked in yet/i);
    await userEvent.click(checkInButton());

    expect(auth.expireSession).toHaveBeenCalledOnce();
  });

  it('shows an error with a retry button when loading fails', async () => {
    vi.mocked(api.myAttendance)
      .mockRejectedValueOnce(new ApiError(0, 'Cannot reach the server.'))
      .mockResolvedValueOnce(pageOf([]));
    render(<TodayCard />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByText(/not checked in yet/i)).toBeInTheDocument();
  });
});
