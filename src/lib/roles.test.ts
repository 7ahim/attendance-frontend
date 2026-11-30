import { describe, expect, it } from 'vitest';
import { navFor } from './roles';

const hrefs = (role: Parameters<typeof navFor>[0]) => navFor(role).map((item) => item.href);

describe('navFor', () => {
  it('shows employees only their own pages', () => {
    expect(hrefs('employee')).toEqual(['/dashboard', '/leave']);
  });

  it('shows managers the team pages and reports', () => {
    expect(hrefs('manager')).toEqual(['/dashboard', '/leave', '/team', '/team/leave', '/reports']);
  });

  it('shows admins the team pages, reports and Users, but not My leave', () => {
    expect(hrefs('admin')).toEqual(['/dashboard', '/team', '/team/leave', '/reports', '/users']);
  });

  it('shows the Users page only to admins', () => {
    expect(hrefs('manager')).not.toContain('/users');
    expect(hrefs('employee')).not.toContain('/users');
  });
});