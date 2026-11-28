import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api';
import { useAuth } from './AuthProvider';
import { LoginForm } from './LoginForm';

const { router, replace } = vi.hoisted(() => {
  const replace = vi.fn();
  return { replace, router: { replace } };
});

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('./AuthProvider', () => ({ useAuth: vi.fn() }));

const login = vi.fn();

beforeEach(() => {
  replace.mockClear();
  login.mockReset();
  vi.mocked(useAuth).mockReturnValue({
    user: null,
    status: 'unauthenticated',
    login,
    logout: vi.fn(),
    expireSession: vi.fn(),
    retry: vi.fn(),
  });
});

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: /sign in/i }));
}

describe('LoginForm', () => {
  it('shows validation messages and does not call the backend when fields are empty', async () => {
    render(<LoginForm />);

    await fillAndSubmit('', '');

    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('rejects an email that is not an email', async () => {
    render(<LoginForm />);

    await fillAndSubmit('not-an-email', 'secret');

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('logs in and goes to the dashboard', async () => {
    login.mockResolvedValue(undefined);
    render(<LoginForm />);

    await fillAndSubmit('eva@example.com', 'secret');

    expect(login).toHaveBeenCalledWith('eva@example.com', 'secret');
    expect(replace).toHaveBeenCalledWith('/dashboard');
  });

  it('shows the backend message when the login is wrong', async () => {
    login.mockRejectedValue(new ApiError(401, 'Invalid email or password'));
    render(<LoginForm />);

    await fillAndSubmit('eva@example.com', 'wrong');

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(replace).not.toHaveBeenCalled();
  });

  it('shows a friendly message when the backend rate-limits the login', async () => {
    login.mockRejectedValue(new ApiError(429, 'Too many requests'));
    render(<LoginForm />);

    await fillAndSubmit('eva@example.com', 'secret');

    expect(await screen.findByRole('alert')).toHaveTextContent(/too many attempts/i);
  });
});
