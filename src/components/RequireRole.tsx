'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import type { Role } from '@/lib/types';
import { useAuth } from './AuthProvider';

interface RequireRoleProps {
  roles?: Role[]; // leave out to allow any logged-in user
  children: ReactNode;
}

// Client-side guard, for UX only. The backend still checks every request.
export function RequireRole({ roles, children }: RequireRoleProps) {
  const { user, status, retry } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  if (status === 'loading') {
    return (
      <p role="status" className="py-6 text-slate-500">
        Loading...
      </p>
    );
  }

  if (status === 'error') {
    return (
      <div role="alert" className="alert alert-error">
        <p>We could not reach the server.</p>
        <button type="button" onClick={retry} className="btn btn-danger btn-sm mt-3">
          Try again
        </button>
      </div>
    );
  }

  if (status === 'unauthenticated' || !user) {
    return (
      <p role="status" className="py-6 text-slate-500">
        Redirecting to login...
      </p>
    );
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div role="alert" className="alert alert-warning">
        <h1 className="font-semibold">Not allowed</h1>
        <p className="mt-1">Your role does not have access to this page.</p>
        <Link href="/dashboard" className="mt-3 inline-block font-medium underline">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}