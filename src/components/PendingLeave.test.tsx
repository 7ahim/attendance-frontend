import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '@/lib/api';
import type { User } from '@/lib/types';
import { leaveRow, pageOf } from '@/test/fixtures';
import { PendingLeave } from './PendingLeave';

const manager: User = {
  id: 'm1',
  name: 'Mia',
  email: 'mia@example.com',
  role: 'manager',
  departmentId: 'd1',
};

const { auth } = vi.hoisted(() => ({
  auth: { user: null as User | null, expireSession: vi.fn() },
}));

vi.mock('./AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, api: { teamLeave: vi.fn(), approveLeave: vi.fn(), rejectLeave: vi.fn() } };
});

beforeEach(() => {
  vi.resetAllMocks();
  auth.user = manager;
});

describe('PendingLeave', () => {
  it('asks only for pending requests and shows who asked', async () => {
    vi.mocked(api.teamLeave).mockResolvedValue(pageOf([leaveRow({ userName: 'Eva' })]));
    render(<PendingLeave />);

    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Eva')).toBeInTheDocument();
    expect(api.teamLeave).toHaveBeenCalledWith(expect.objectContaining({ status: 'pending' }));
  });

  it('shows no buttons on your own request', async () => {
    vi.mocked(api.teamLeave).mockResolvedValue(pageOf([leaveRow({ userId: 'm1', userName: 'Mia' })]));
    render(<PendingLeave />);

    expect(await screen.findByText('Your own request')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /approve/i })).not.toBeInTheDocument();
  });

  it('approves a request and reloads the list', async () => {
    vi.mocked(api.teamLeave)
      .mockResolvedValueOnce(pageOf([leaveRow()]))
      .mockResolvedValueOnce(pageOf([]));
    vi.mocked(api.approveLeave).mockResolvedValue({ leaveRequest: {} as never });
    render(<PendingLeave />);

    await userEvent.click(await screen.findByRole('button', { name: /approve request from eva/i }));

    expect(api.approveLeave).toHaveBeenCalledWith('l1');
    expect(await screen.findByText(/no pending leave requests/i)).toBeInTheDocument();
  });

  it('rejects a request', async () => {
    vi.mocked(api.teamLeave).mockResolvedValue(pageOf([leaveRow()]));
    vi.mocked(api.rejectLeave).mockResolvedValue({ leaveRequest: {} as never });
    render(<PendingLeave />);

    await userEvent.click(await screen.findByRole('button', { name: /reject request from eva/i }));

    expect(api.rejectLeave).toHaveBeenCalledWith('l1');
  });

  it('shows a friendly message when the backend answers 403', async () => {
    vi.mocked(api.teamLeave).mockResolvedValue(pageOf([leaveRow()]));
    vi.mocked(api.approveLeave).mockRejectedValue(new ApiError(403, 'Forbidden'));
    render(<PendingLeave />);

    await userEvent.click(await screen.findByRole('button', { name: /approve request from eva/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('You are not allowed to do this.');
  });

  it('shows the backend message when the request was already decided', async () => {
    vi.mocked(api.teamLeave).mockResolvedValue(pageOf([leaveRow()]));
    vi.mocked(api.rejectLeave).mockRejectedValue(new ApiError(409, 'Leave request is already approved'));
    render(<PendingLeave />);

    await userEvent.click(await screen.findByRole('button', { name: /reject request from eva/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Leave request is already approved');
  });

  it('shows an empty state', async () => {
    vi.mocked(api.teamLeave).mockResolvedValue(pageOf([]));
    render(<PendingLeave />);

    expect(await screen.findByText(/no pending leave requests/i)).toBeInTheDocument();
  });

  it('shows an error and can try again', async () => {
    vi.mocked(api.teamLeave)
      .mockRejectedValueOnce(new ApiError(500, 'Internal server error'))
      .mockResolvedValueOnce(pageOf([leaveRow()]));
    render(<PendingLeave />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error');
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
});
