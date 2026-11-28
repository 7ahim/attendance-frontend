'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { navFor } from '@/lib/roles';
import { useAuth } from './AuthProvider';

export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  // No navbar on the login page or while we do not know who the user is.
  if (!user) return null;

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // The local state is cleared anyway. If the server could not clear the cookie,
      // the next page load will log the user in again.
    }
    router.replace('/login');
  }

  return (
    <header className="border-b bg-white">
      <nav aria-label="Main" className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
        <span className="font-semibold">Attendance</span>
        <ul className="flex flex-wrap gap-1">
          {navFor(user.role).map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={pathname === item.href ? 'page' : undefined}
                className={`rounded px-3 py-1 text-sm hover:bg-slate-100 ${
                  pathname === item.href ? 'bg-slate-100 font-medium' : ''
                }`}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <span>
            {user.name}{' '}
            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs capitalize">{user.role}</span>
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded border border-slate-300 px-3 py-1 hover:bg-slate-100"
          >
            Log out
          </button>
        </div>
      </nav>
    </header>
  );
}
