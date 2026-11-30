'use client';

import { useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';

// Loaders. They all use role="status", so screen readers announce them.
// - AppSplash: shown when the website is opened. It stays for at least 2 seconds so the
//   check mark can finish drawing, then fades out.
// - FullPageLoader: the full-screen picture itself. Also used when signing out.
// - SectionLoader: grey shimmering rows inside a page while one block of data loads.
//
// Moving between pages must stay fast, so those loaders do NOT have a fixed time. They stay
// invisible for the first 0.2 seconds (CSS "loader-delay"), so a quick load never flashes them.

export const SPLASH_MIN_MS = 2000; // the shortest time the splash and the sign-out screen stay
export const FADE_MS = 400; // must match "loader-closing" in globals.css

interface FullPageLoaderProps {
  label?: string;
  delayed?: boolean; // wait 0.2 s before appearing (for loaders that may be gone almost at once)
  closing?: boolean; // fade out
}

export function FullPageLoader({ label = 'Loading...', delayed = false, closing = false }: FullPageLoaderProps) {
  return (
    <div
      role="status"
      className={`fixed inset-0 flex flex-col items-center justify-center gap-7 bg-canvas ${
        delayed ? 'loader-delay z-40' : 'z-50' // the splash and sign-out screens sit above the rest
      } ${closing ? 'loader-closing' : ''}`}
    >
      <div className="relative h-20 w-20">
        {/* The ring grows and fades behind the logo, over and over. */}
        <span className="loader-ring absolute inset-0 rounded-2xl bg-brand-700/30" />
        {/* Same drawing as the Logo component, but the check mark draws itself once. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 32 32"
          className="loader-tile relative h-20 w-20 rounded-2xl text-brand-700 shadow-xl shadow-brand-700/30"
        >
          <rect width="32" height="32" rx="9" fill="currentColor" />
          <path
            className="loader-check"
            d="M9 16.5l4.5 4.5L23 11"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="text-center">
        <p className="text-xl font-bold tracking-tight text-slate-900">Attendify</p>
        <p className="mt-1 text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}

// Put this once in the root layout. It lives as long as the browser tab, so it only shows
// when the website is opened or refreshed, never when moving from page to page.
export function AppSplash() {
  const { status } = useAuth();
  const [minTimePassed, setMinTimePassed] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinTimePassed(true), SPLASH_MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  // Leave only when BOTH are true: 2 seconds passed and the backend has answered.
  const closing = minTimePassed && status !== 'loading';

  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => setGone(true), FADE_MS);
    return () => clearTimeout(timer);
  }, [closing]);

  if (gone) return null;
  return <FullPageLoader closing={closing} />;
}

export function SectionLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div role="status" className="loader-delay space-y-3 py-1">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="skeleton h-4 w-1/3 rounded" />
      <div aria-hidden="true" className="skeleton h-11 w-full rounded-lg" />
      <div aria-hidden="true" className="skeleton h-11 w-full rounded-lg" />
      <div aria-hidden="true" className="skeleton h-11 w-2/3 rounded-lg" />
    </div>
  );
}