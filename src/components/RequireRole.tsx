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
      <p role="status" className="p-6 text-slate-600">
        Loading...
      </p>
    );
  }

  if (status === 'error') {
    return (
      <div role="alert" className="m-6 rounded border border-red-200 bg-red-50 p-4 text-red-800">
        <p>We could not reach the server.</p>
        <button
          type="button"
          onClick={retry}
          className="mt-2 rounded bg-red-700 px-3 py-1 text-white hover:bg-red-800"
        >
          Try again
        </button>
      </div>
    );
  }

  if (status === 'unauthenticated' || !user) {
    return (
      <p role="status" className="p-6 text-slate-600">
        Redirecting to login...
      </p>
    );
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div role="alert" className="m-6 rounded border border-amber-200 bg-amber-50 p-4 text-amber-900">
        <h1 className="font-semibold">Not allowed</h1>
        <p className="mt-1">Your role does not have access to this page.</p>
        <Link href="/dashboard" className="mt-2 inline-block underline">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
