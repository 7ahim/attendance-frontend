'use client';

import { RequireRole } from '@/components/RequireRole';
import { UserManager } from '@/components/UserManager';

export default function UsersPage() {
  return (
    <RequireRole roles={['admin']}>
      <div className="space-y-6">
        <h1 className="page-title">Users</h1>
        <UserManager />
      </div>
    </RequireRole>
  );
}