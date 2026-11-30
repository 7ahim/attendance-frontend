import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '@/lib/api';
import type { ManagedUser, User } from '@/lib/types';
import { pageOf } from '@/test/fixtures';
import { UserManager } from './UserManager';

const admin: User = { id: 'a1', name: 'Ada', email: 'ada@example.com', role: 'admin', departmentId: null };

const { auth } = vi.hoisted(() => ({
  auth: { user: null as User | null, expireSession: vi.fn() },
}));

vi.mock('./AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    api: { users: vi.fn(), createUser: vi.fn(), deleteUser: vi.fn(), departments: vi.fn() },
  };
});

function managed(overrides: Partial<ManagedUser> = {}): ManagedUser {
  return {
    id: 'u1',
    name: 'Eva',
    email: 'eva@example.com',
    role: 'employee',
    departmentId: 'd1',
    departmentName: 'Engineering',
    createdAt: '2026-03-01T05:00:00.000Z',
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  auth.user = admin;
  vi.mocked(api.departments).mockResolvedValue({
    data: [{ id: 'd1', name: 'Engineering', createdAt: '2026-01-01T00:00:00.000Z' }],
  });
});

describe('UserManager', () => {
  it('lists users and has no delete button on your own row', async () => {
    vi.mocked(api.users).mockResolvedValue(
      pageOf([managed({ id: 'a1', name: 'Ada', role: 'admin', departmentName: null }), managed()]),
    );
    render(<UserManager />);

    expect(await screen.findByText('Eva')).toBeInTheDocument();
    expect(screen.getByText('You')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete Eva' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete Ada' })).not.toBeInTheDocument();
  });

  it('asks for confirmation before deleting, then deletes and reloads', async () => {
    vi.mocked(api.users)
      .mockResolvedValueOnce(pageOf([managed()]))
      .mockResolvedValueOnce(pageOf([]));
    vi.mocked(api.deleteUser).mockResolvedValue(undefined);
    render(<UserManager />);

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Eva' }));
    expect(api.deleteUser).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete Eva' }));

    expect(api.deleteUser).toHaveBeenCalledWith('u1');
    expect(await screen.findByText(/no users yet/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent("Eva's account was deleted");
  });

  it('can cancel a delete', async () => {
    vi.mocked(api.users).mockResolvedValue(pageOf([managed()]));
    render(<UserManager />);

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Eva' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(api.deleteUser).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Delete Eva' })).toBeInTheDocument();
  });

  it('shows the backend message when a delete fails', async () => {
    vi.mocked(api.users).mockResolvedValue(pageOf([managed()]));
    vi.mocked(api.deleteUser).mockRejectedValue(new ApiError(404, 'User not found'));
    render(<UserManager />);

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Eva' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete Eva' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('User not found');
  });

  it('validates the form before calling the backend', async () => {
    vi.mocked(api.users).mockResolvedValue(pageOf([]));
    render(<UserManager />);
    await screen.findByText(/no users yet/i);

    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText('Choose a department', { selector: 'p' })).toBeInTheDocument();
    expect(api.createUser).not.toHaveBeenCalled();
  });

  it('creates an employee with a department', async () => {
    vi.mocked(api.users).mockResolvedValue(pageOf([]));
    vi.mocked(api.createUser).mockResolvedValue({ user: managed({ name: 'Newbie' }) });
    render(<UserManager />);
    await screen.findByText(/no users yet/i);

    await userEvent.type(screen.getByLabelText('Name'), 'Newbie');
    await userEvent.type(screen.getByLabelText('Email'), 'newbie@example.com');
    await userEvent.type(screen.getByLabelText('Temporary password'), 'long-enough-pw');
    await userEvent.selectOptions(await screen.findByLabelText('Department'), 'd1');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(api.createUser).toHaveBeenCalledWith({
      name: 'Newbie',
      email: 'newbie@example.com',
      password: 'long-enough-pw',
      role: 'employee',
      departmentId: 'd1',
    });
    expect(await screen.findByText('Account created for Newbie.')).toBeInTheDocument();
  });

  it('hides the department for admins and sends none', async () => {
    vi.mocked(api.users).mockResolvedValue(pageOf([]));
    vi.mocked(api.createUser).mockResolvedValue({ user: managed({ role: 'admin' }) });
    render(<UserManager />);
    await screen.findByText(/no users yet/i);

    await userEvent.selectOptions(screen.getByLabelText('Role'), 'admin');
    expect(screen.queryByLabelText('Department')).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Name'), 'Boss');
    await userEvent.type(screen.getByLabelText('Email'), 'boss@example.com');
    await userEvent.type(screen.getByLabelText('Temporary password'), 'long-enough-pw');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(api.createUser).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'admin', departmentId: null }),
    );
  });

  it('shows the backend message for a duplicate email', async () => {
    vi.mocked(api.users).mockResolvedValue(pageOf([]));
    vi.mocked(api.createUser).mockRejectedValue(
      new ApiError(409, 'An account with this email already exists'),
    );
    render(<UserManager />);
    await screen.findByText(/no users yet/i);

    await userEvent.type(screen.getByLabelText('Name'), 'Dup');
    await userEvent.type(screen.getByLabelText('Email'), 'dup@example.com');
    await userEvent.type(screen.getByLabelText('Temporary password'), 'long-enough-pw');
    await userEvent.selectOptions(await screen.findByLabelText('Department'), 'd1');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText(/already exists/i)).toBeInTheDocument();
  });
});