import type { Role } from './types';

export interface NavItem {
  href: string;
  label: string;
  roles: Role[]; // who sees this link
}

const everyone: Role[] = ['admin', 'manager', 'employee'];
const staff: Role[] = ['admin', 'manager'];

// One list drives the navbar. This is only for UX: the backend enforces real access.
export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', roles: everyone },
  { href: '/leave', label: 'My leave', roles: everyone },
  { href: '/team', label: 'Team attendance', roles: staff },
  { href: '/team/leave', label: 'Leave approvals', roles: staff },
  { href: '/reports', label: 'Reports', roles: staff },
];

export function navFor(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}
