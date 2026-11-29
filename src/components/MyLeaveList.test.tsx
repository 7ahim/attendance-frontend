import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '@/lib/api';
import { leaveRow, pageOf } from '@/test/fixtures';
import { MyLeaveList } from './MyLeaveList';

const { auth } = vi.hoisted(() => ({ auth: { expireSession: vi.fn() } }));

vi.mock('./AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, api: { myLeave: vi.fn() } };
});

beforeEach(() => {
  vi.resetAllMocks();
});

describe('MyLeaveList', () => {
  it('shows a loading message, then the requests with their status', async () => {
    vi.mocked(api.myLeave).mockResolvedValue(pageOf([leaveRow({ status: 'approved' })]));
    render(<MyLeaveList />);

    expect(screen.getByRole('status')).toHaveTextContent(/loading/i);
    const table = await screen.findByRole('table');
    // "Approved" is also an option in the status filter, so look only inside the table
    expect(within(table).getByText('Approved')).toBeInTheDocument();
  });

  it('shows an empty state when there are no requests', async () => {
    vi.mocked(api.myLeave).mockResolvedValue(pageOf([]));
    render(<MyLeaveList />);

    expect(await screen.findByText(/not requested any leave yet/i)).toBeInTheDocument();
  });

  it('shows an error and can try again', async () => {
    vi.mocked(api.myLeave)
      .mockRejectedValueOnce(new ApiError(500, 'Internal server error'))
      .mockResolvedValueOnce(pageOf([leaveRow()]));
    render(<MyLeaveList />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error');
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('asks the backend for only one status when the filter changes', async () => {
    vi.mocked(api.myLeave).mockResolvedValue(pageOf([leaveRow()]));
    render(<MyLeaveList />);
    await screen.findByRole('table');

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'approved' } });

    await waitFor(() =>
      expect(api.myLeave).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'approved', page: 1 }),
      ),
    );
  });
});