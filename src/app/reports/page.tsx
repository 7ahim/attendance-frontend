'use client';

import { MonthlyReport } from '@/components/MonthlyReport';
import { RequireRole } from '@/components/RequireRole';

export default function ReportsPage() {
  return (
    <RequireRole roles={['manager', 'admin']}>
      <div className="space-y-6">
        <h1 className="page-title">Monthly reports</h1>
        <MonthlyReport />
      </div>
    </RequireRole>
  );
}