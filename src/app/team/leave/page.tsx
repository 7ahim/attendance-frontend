'use client';

import { PendingLeave } from '@/components/PendingLeave';
import { RequireRole } from '@/components/RequireRole';

export default function TeamLeavePage() {
  return (
    <RequireRole roles={['manager', 'admin']}>
      <h1 className="mb-4 text-2xl font-semibold">Leave approvals</h1>
      <PendingLeave />
    </RequireRole>
  );
}