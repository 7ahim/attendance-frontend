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

  it('shows admins the same links as managers', () => {
    expect(hrefs('admin')).toEqual(hrefs('manager'));
  });
});
