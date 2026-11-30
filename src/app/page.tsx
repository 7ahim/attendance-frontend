'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { FullPageLoader } from '@/components/Loader';

// The home page has no content: it only sends people to the right place.
export default function HomePage() {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') router.replace('/dashboard');
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  if (status === 'error') {
    return (
      <p role="alert" className="alert alert-error">
        We could not reach the server. Please try again later.
      </p>
    );
  }
  return <FullPageLoader delayed />;
}