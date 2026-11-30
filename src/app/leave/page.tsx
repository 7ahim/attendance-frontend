'use client';

import { useState } from 'react';
import { LeaveForm } from '@/components/LeaveForm';
import { MyLeaveList } from '@/components/MyLeaveList';
import { RequireRole } from '@/components/RequireRole';

// Every role can ask for leave (the backend allows it), so no role restriction here.
export default function LeavePage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <RequireRole>
      <div className="space-y-6">
        <h1 className="page-title">My leave</h1>
        <LeaveForm onCreated={() => setRefreshKey((n) => n + 1)} />
        <MyLeaveList refreshKey={refreshKey} />
      </div>
    </RequireRole>
  );
}