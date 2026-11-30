'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { navFor } from '@/lib/roles';
import { useAuth } from './AuthProvider';
import { Avatar } from './Avatar';
import { FADE_MS, FullPageLoader, SPLASH_MIN_MS } from './Loader';
import { Logo } from './Logo';

export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  // idle -> showing (sign-out screen on) -> fading (screen fades out) -> idle
  const [signOut, setSignOut] = useState<'idle' | 'showing' | 'fading'>('idle');
  // The phone menu is closed by default and closes again after every page change.
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [pathname]);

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
            Attendify
          </span>

          {/* Menu button: only on phones and small tablets (below lg). */}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="main-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 focus-visible:outline-white lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>

          {/* Closed on a phone until the button is pressed. Always visible from lg: up. */}
          <div
            id="main-menu"
            className={`${menuOpen ? 'flex' : 'hidden'} order-last w-full flex-col gap-4 lg:order-none lg:ml-0 lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:items-center lg:gap-6`}
          >
            <ul className="flex flex-col gap-1 lg:flex-row lg:flex-wrap">
              {navFor(user.role).map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={pathname === item.href ? 'page' : undefined}
                    className={`block rounded-lg px-3 py-2.5 text-sm transition-colors duration-200 focus-visible:outline-white lg:py-2 ${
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

            <div className="flex items-center gap-3 border-t border-white/10 pt-4 lg:ml-auto lg:border-0 lg:pt-0">
              <Avatar name={user.name} />
              <div className="min-w-0 text-sm leading-tight">
                <div className="truncate font-medium">{user.name}</div>
                <div className="text-xs capitalize text-slate-400">{user.role}</div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="ml-auto rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-200 transition duration-200 hover:border-white/30 hover:bg-white/10 hover:text-white active:scale-[0.97] focus-visible:outline-white lg:ml-0 lg:py-1.5"
              >
                Log out
              </button>
            </div>
          </div>
        </nav>
      </header>
    </>
  );
}