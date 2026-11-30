'use client';

import { useState } from 'react';
import { AttendanceHistory } from '@/components/AttendanceHistory';
import { RequireRole } from '@/components/RequireRole';
import { TodayCard } from '@/components/TodayCard';

// Every role can check in (the backend allows it), so this page has no role restriction.
export default function DashboardPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <RequireRole>
      <div className="space-y-6">
        <h1 className="page-title">Dashboard</h1>
        <TodayCard onChanged={() => setRefreshKey((n) => n + 1)} />
        <AttendanceHistory refreshKey={refreshKey} />
      </div>
    </RequireRole>
  );
}