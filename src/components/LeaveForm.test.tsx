import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '@/lib/api';
import { daysAgoLocal } from '@/lib/format';
import { LeaveForm } from './LeaveForm';

const { auth } = vi.hoisted(() => ({ auth: { expireSession: vi.fn() } }));

vi.mock('./AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, api: { createLeave: vi.fn() } };
});

beforeEach(() => {
  vi.resetAllMocks();
});

const inDays = (n: number) => daysAgoLocal(-n); // a negative number looks into the future

async function fillAndSubmit(values: { start?: string; end?: string; reason?: string }) {
  if (values.start) fireEvent.change(screen.getByLabelText('Start date'), { target: { value: values.start } });
  if (values.end) fireEvent.change(screen.getByLabelText('End date'), { target: { value: values.end } });
  if (values.reason) await userEvent.type(screen.getByLabelText('Reason'), values.reason);
  await userEvent.click(screen.getByRole('button', { name: 'Submit request' }));
}

describe('LeaveForm', () => {
  it('shows validation messages and does not call the backend when the form is empty', async () => {
    render(<LeaveForm />);

    await fillAndSubmit({});

    expect(screen.getAllByText('Pick a date')).toHaveLength(2);
    expect(screen.getByText('Reason is required')).toBeInTheDocument();
    expect(api.createLeave).not.toHaveBeenCalled();
  });

  it('rejects a start date in the past', async () => {
    render(<LeaveForm />);

    await fillAndSubmit({ start: daysAgoLocal(2), end: daysAgoLocal(1), reason: 'Trip' });

    expect(screen.getByText('Leave cannot start in the past')).toBeInTheDocument();
    expect(api.createLeave).not.toHaveBeenCalled();
  });

  it('rejects an end date before the start date', async () => {
    render(<LeaveForm />);

    await fillAndSubmit({ start: inDays(5), end: inDays(2), reason: 'Trip' });

    expect(screen.getByText(/must not be before the start date/i)).toBeInTheDocument();
    expect(api.createLeave).not.toHaveBeenCalled();
  });

  it('sends the request, confirms it and clears the form', async () => {
    vi.mocked(api.createLeave).mockResolvedValue({ leaveRequest: {} as never });
    const onCreated = vi.fn();
    render(<LeaveForm onCreated={onCreated} />);

    await fillAndSubmit({ start: inDays(1), end: inDays(3), reason: 'Family event' });

    expect(await screen.findByRole('status')).toHaveTextContent(/submitted/i);
    expect(api.createLeave).toHaveBeenCalledWith({
      startDate: inDays(1),
      endDate: inDays(3),
      reason: 'Family event',
    });
    expect(screen.getByLabelText('Reason')).toHaveValue('');
    expect(onCreated).toHaveBeenCalledOnce();
  });

  it('shows the backend message for an overlapping request and keeps what was typed', async () => {
    vi.mocked(api.createLeave).mockRejectedValue(
      new ApiError(409, 'You already have a pending or approved leave request on these dates'),
    );
    render(<LeaveForm />);

    await fillAndSubmit({ start: inDays(1), end: inDays(2), reason: 'Trip' });

    expect(await screen.findByRole('alert')).toHaveTextContent(/already have a pending or approved/i);
    expect(screen.getByLabelText('Reason')).toHaveValue('Trip');
  });

  it('puts backend field errors under the right field', async () => {
    vi.mocked(api.createLeave).mockRejectedValue(
      new ApiError(400, 'Validation failed', [{ path: 'endDate', message: 'backend says no' }]),
    );
    render(<LeaveForm />);

    await fillAndSubmit({ start: inDays(1), end: inDays(2), reason: 'Trip' });

    expect(await screen.findByText('backend says no')).toBeInTheDocument();
  });

  it('logs the user out locally on 401', async () => {
    vi.mocked(api.createLeave).mockRejectedValue(new ApiError(401, 'Unauthorized'));
    render(<LeaveForm />);

    await fillAndSubmit({ start: inDays(1), end: inDays(2), reason: 'Trip' });

    expect(auth.expireSession).toHaveBeenCalledOnce();
  });
});
