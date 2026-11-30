'use client';

import { RequireRole } from '@/components/RequireRole';
import { TeamAttendance } from '@/components/TeamAttendance';

export default function TeamPage() {
  return (
    <RequireRole roles={['manager', 'admin']}>
      <div className="space-y-6">
        <h1 className="page-title">Team attendance</h1>
        <TeamAttendance />
      </div>
    </RequireRole>
  );
}