'use client';

import { RequireRole } from '@/components/RequireRole';
import { useAuth } from '@/components/AuthProvider';

// Placeholder so login has somewhere to land. STEP 3 replaces it with the real dashboard.
export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <RequireRole>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-2 text-slate-600">Welcome, {user?.name}.</p>
    </RequireRole>
  );
}