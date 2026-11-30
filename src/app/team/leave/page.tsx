'use client';

import { PendingLeave } from '@/components/PendingLeave';
import { RequireRole } from '@/components/RequireRole';

export default function TeamLeavePage() {
  return (
    <RequireRole roles={['manager', 'admin']}>
      <div className="space-y-6">
        <h1 className="page-title">Leave approvals</h1>
        <PendingLeave />
      </div>
    </RequireRole>
  );
}