'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { LoginForm } from '@/components/LoginForm';

export default function LoginPage() {
  const { status } = useAuth();
  const router = useRouter();

  // Someone who is already logged in has no reason to see the login form.
  useEffect(() => {
    if (status === 'authenticated') router.replace('/dashboard');
  }, [status, router]);

  return (
    <div className="mx-auto mt-16 max-w-sm">
      <h1 className="mb-4 text-center text-2xl font-semibold">Office Attendance</h1>
      <LoginForm />
    </div>
  );
}