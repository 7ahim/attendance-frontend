'use client';

import { RequireRole } from '@/components/RequireRole';
import { TeamAttendance } from '@/components/TeamAttendance';

export default function TeamPage() {
  return (
    <RequireRole roles={['manager', 'admin']}>
      <h1 className="mb-4 text-2xl font-semibold">Team attendance</h1>
      <TeamAttendance />
    </RequireRole>
  );
}