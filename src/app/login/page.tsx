'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { LoginForm } from '@/components/LoginForm';
import { Logo } from '@/components/Logo';

export default function LoginPage() {
  const { status } = useAuth();
  const router = useRouter();

  // Someone who is already logged in has no reason to see the login form.
  useEffect(() => {
    if (status === 'authenticated') router.replace('/dashboard');
  }, [status, router]);

  return (
    <div className="mx-auto mt-8 max-w-sm sm:mt-16">
      <div className="mb-6 flex flex-col items-center gap-4">
        <Logo className="h-14 w-14 rounded-xl text-brand-700 shadow-lg shadow-brand-700/25" />
        <h1 className="page-title">Office Attendance</h1>
      </div>
      <LoginForm />
    </div>
  );
}