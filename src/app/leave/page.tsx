'use client';

import { useState } from 'react';
import { LeaveForm } from '@/components/LeaveForm';
import { MyLeaveList } from '@/components/MyLeaveList';
import { RequireRole } from '@/components/RequireRole';

// Managers and employees can ask for leave. Admins cannot (the backend refuses it too).
export default function LeavePage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <RequireRole roles={['manager', 'employee']}>
      <div className="space-y-6">
        <h1 className="page-title">My leave</h1>
        <LeaveForm onCreated={() => setRefreshKey((n) => n + 1)} />
        <MyLeaveList refreshKey={refreshKey} />
      </div>
    </RequireRole>
  );
}