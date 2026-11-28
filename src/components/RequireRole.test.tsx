import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@/lib/types';
import { useAuth } from './AuthProvider';
import { RequireRole } from './RequireRole';

const { router, replace } = vi.hoisted(() => {
  const replace = vi.fn();
  return { replace, router: { replace } };
});

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('./AuthProvider', () => ({ useAuth: vi.fn() }));

const employee: User = {
  id: '1',
  name: 'Eva',
  email: 'eva@example.com',
  role: 'employee',
  departmentId: null,
};

function setAuth(overrides: Partial<ReturnType<typeof useAuth>>) {
  vi.mocked(useAuth).mockReturnValue({
    user: null,
    status: 'loading',
    login: vi.fn(),
    logout: vi.fn(),
    expireSession: vi.fn(),
    retry: vi.fn(),
    ...overrides,
  });
}

beforeEach(() => {
  replace.mockClear();
});

describe('RequireRole', () => {
  it('shows a loading message while we ask the backend who the user is', () => {
    setAuth({ status: 'loading' });
    render(<RequireRole>secret</RequireRole>);

    expect(screen.getByRole('status')).toHaveTextContent(/loading/i);
    expect(screen.queryByText('secret')).not.toBeInTheDocument();
  });

  it('redirects to /login when nobody is logged in', () => {
    setAuth({ status: 'unauthenticated' });
    render(<RequireRole>secret</RequireRole>);

    expect(replace).toHaveBeenCalledWith('/login');
    expect(screen.queryByText('secret')).not.toBeInTheDocument();
  });

  it('shows the page to any logged-in user when no roles are required', () => {
    setAuth({ status: 'authenticated', user: employee });
    render(<RequireRole>secret</RequireRole>);

    expect(screen.getByText('secret')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('shows the page when the role is allowed', () => {
    setAuth({ status: 'authenticated', user: { ...employee, role: 'manager' } });
    render(<RequireRole roles={['manager', 'admin']}>secret</RequireRole>);

    expect(screen.getByText('secret')).toBeInTheDocument();
  });

  it('shows a not-allowed message when the role is wrong', () => {
    setAuth({ status: 'authenticated', user: employee });
    render(<RequireRole roles={['manager', 'admin']}>secret</RequireRole>);

    expect(screen.getByRole('alert')).toHaveTextContent(/not allowed/i);
    expect(screen.queryByText('secret')).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('offers a retry when the backend cannot be reached', async () => {
    const retry = vi.fn();
    setAuth({ status: 'error', retry });
    render(<RequireRole>secret</RequireRole>);

    await userEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(retry).toHaveBeenCalledOnce();
  });
});
