'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { navFor } from '@/lib/roles';
import { useAuth } from './AuthProvider';
import { Avatar } from './Avatar';
import { FADE_MS, FullPageLoader, SPLASH_MIN_MS } from './Loader';
import { Logo } from './Logo';
// import Image from 'next/image';

export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  // idle -> showing (sign-out screen on) -> fading (screen fades out) -> idle
  const [signOut, setSignOut] = useState<'idle' | 'showing' | 'fading'>('idle');

  // The sign-out screen is drawn here, not inside the header, because the header disappears
  // the moment the user is cleared.
  const signOutScreen =
    signOut === 'idle' ? null : (
      <FullPageLoader label="Signing out..." closing={signOut === 'fading'} />
    );

  // No navbar on the login page or while we do not know who the user is.
  if (!user) return signOutScreen;

  async function handleLogout() {
    setSignOut('showing');
    const minimumTime = new Promise((resolve) => setTimeout(resolve, SPLASH_MIN_MS));
    try {
      await logout();
    } catch {
      // The local state is cleared anyway. If the server could not clear the cookie,
      // the next page load will log the user in again.
    }
    await minimumTime; // let the check mark finish drawing
    router.replace('/login');
    setSignOut('fading');
    setTimeout(() => setSignOut('idle'), FADE_MS);
  }

  return (
    <>
      {signOutScreen}
      <header className="sticky top-0 z-10 bg-slate-900 text-white">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6"
        >
          <span className="flex items-center gap-2.5 text-base font-semibold">
            <Logo className="h-8 w-8 text-brand-600" />
          {/* <Image
            src="/logo.png"
          alt="Logo"
          width={32}
          height={32}
          className="h-8 w-8 text-brand-600 "
          /> */}
            Attendify
          </span>

          {/* On a phone the menu moves to its own row below the logo and the user. */}
          <ul className="order-last flex w-full flex-wrap gap-1 sm:order-none sm:w-auto">
            {navFor(user.role).map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={pathname === item.href ? 'page' : undefined}
                  className={`block rounded-lg px-3 py-2 text-sm transition-colors duration-200 focus-visible:outline-white ${
                    pathname === item.href
                      ? 'bg-white/10 font-medium text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="ml-auto flex items-center gap-3">
            <Avatar name={user.name} />
            <div className="text-sm leading-tight">
              <div className="font-medium">{user.name}</div>
              <div className="text-xs capitalize text-slate-400">{user.role}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-slate-200 transition duration-200 hover:border-white/30 hover:bg-white/10 hover:text-white active:scale-[0.97] focus-visible:outline-white"
            >
              Log out
            </button>
          </div>
        </nav>
      </header>
    </>
  );
}