import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '@/lib/api';
import { saveBlob } from '@/lib/download';
import { currentMonthLocal } from '@/lib/format';
import type { MonthlyReport as MonthlyReportData, User } from '@/lib/types';
import { MonthlyReport } from './MonthlyReport';

const { auth } = vi.hoisted(() => ({
  auth: { user: null as User | null, expireSession: vi.fn() },
}));

vi.mock('./AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('@/lib/download', () => ({ saveBlob: vi.fn() }));
vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    api: {
      monthlyReport: vi.fn(),
      monthlyReportCsv: vi.fn(),
      departments: vi.fn(),
      departmentUsers: vi.fn(),
    },
  };
});

const manager: User = {
  id: 'm1',
  name: 'Mia',
  email: 'mia@example.com',
  role: 'manager',
  departmentId: 'd1',
};

function report(name = 'Eva Employee'): MonthlyReportData {
  return {
    month: currentMonthLocal(),
    data: [
      {
        userId: 'u1',
        name,
        email: 'eva@example.com',
        departmentName: 'Engineering',
        daysPresent: 20,
        lateCount: 2,
        earlyLeaveCount: 1,
        leaveDays: 3,
        totalMinutes: 9600,
        totalHours: 160,
      },
    ],
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  auth.user = manager;
  vi.mocked(api.departmentUsers).mockResolvedValue({ data: [] });
});

describe('MonthlyReport', () => {
  it('loads the current month and shows the summary', async () => {
    vi.mocked(api.monthlyReport).mockResolvedValue(report());
    render(<MonthlyReport />);

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Eva Employee')).toBeInTheDocument();
    expect(within(table).getByText('160 h')).toBeInTheDocument();
    expect(api.monthlyReport).toHaveBeenCalledWith(
      expect.objectContaining({ month: currentMonthLocal() }),
    );
  });

  it('loads again when the month changes', async () => {
    vi.mocked(api.monthlyReport).mockResolvedValue(report());
    render(<MonthlyReport />);
    await screen.findByRole('table');

    fireEvent.change(screen.getByLabelText('Month'), { target: { value: '2026-02' } });

    await waitFor(() =>
      expect(api.monthlyReport).toHaveBeenLastCalledWith(expect.objectContaining({ month: '2026-02' })),
    );
  });

  it('does not call the backend when the month is cleared', async () => {
    vi.mocked(api.monthlyReport).mockResolvedValue(report());
    render(<MonthlyReport />);
    await screen.findByRole('table');

    fireEvent.change(screen.getByLabelText('Month'), { target: { value: '' } });

    expect(await screen.findByRole('alert')).toHaveTextContent('Pick a month.');
    expect(api.monthlyReport).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Download CSV' })).toBeDisabled();
  });

  it('shows an empty state', async () => {
    vi.mocked(api.monthlyReport).mockResolvedValue({ month: currentMonthLocal(), data: [] });
    render(<MonthlyReport />);

    expect(await screen.findByText(/no data for this selection/i)).toBeInTheDocument();
  });

  it('shows a friendly message on 403', async () => {
    vi.mocked(api.monthlyReport).mockRejectedValue(new ApiError(403, 'Forbidden'));
    render(<MonthlyReport />);

    expect(await screen.findByRole('alert')).toHaveTextContent('You are not allowed to do this.');
  });

  it('shows an error and can try again', async () => {
    vi.mocked(api.monthlyReport)
      .mockRejectedValueOnce(new ApiError(500, 'Internal server error'))
      .mockResolvedValueOnce(report());
    render(<MonthlyReport />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error');
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('renders names as text, never as HTML', async () => {
    vi.mocked(api.monthlyReport).mockResolvedValue(report('<b>Mallory</b>'));
    const { container } = render(<MonthlyReport />);

    expect(await screen.findByText('<b>Mallory</b>')).toBeInTheDocument();
    expect(container.querySelector('table b')).toBeNull();
  });

  it('downloads the CSV that the backend builds', async () => {
    vi.mocked(api.monthlyReport).mockResolvedValue(report());
    const blob = new Blob(['Name,Email']);
    vi.mocked(api.monthlyReportCsv).mockResolvedValue(blob);
    render(<MonthlyReport />);
    await screen.findByRole('table');

    await userEvent.click(screen.getByRole('button', { name: 'Download CSV' }));

    await waitFor(() =>
      expect(saveBlob).toHaveBeenCalledWith(blob, `attendance-report-${currentMonthLocal()}.csv`),
    );
    expect(api.monthlyReportCsv).toHaveBeenCalledWith(
      expect.objectContaining({ month: currentMonthLocal() }),
    );
  });

  it('shows a message when the download is refused', async () => {
    vi.mocked(api.monthlyReport).mockResolvedValue(report());
    vi.mocked(api.monthlyReportCsv).mockRejectedValue(new ApiError(403, 'Forbidden'));
    render(<MonthlyReport />);
    await screen.findByRole('table');

    await userEvent.click(screen.getByRole('button', { name: 'Download CSV' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('You are not allowed to do this.');
    expect(saveBlob).not.toHaveBeenCalled();
  });
});
