'use client';

import { MonthlyReport } from '@/components/MonthlyReport';
import { RequireRole } from '@/components/RequireRole';

export default function ReportsPage() {
  return (
    <RequireRole roles={['manager', 'admin']}>
      <h1 className="mb-4 text-2xl font-semibold">Monthly reports</h1>
      <MonthlyReport />
    </RequireRole>
  );
}