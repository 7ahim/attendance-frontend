'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { ApiError, errorMessage } from '@/lib/api';

export interface ApiData<T> {
  data: T | null;
  error: string | null; // friendly text, safe to show
  loading: boolean;
  reload: () => void;
}

// Loads data when the component appears and again whenever `key` changes.
// Put every input of the request (filters, page...) in the key, e.g. `${from}|${to}|${page}`.
// A 401 answer logs the user out locally, so the route guard sends them to /login.
export function useApiData<T>(fetcher: () => Promise<T>, key: string): ApiData<T> {
  const { expireSession } = useAuth();
  const fetcherRef = useRef(fetcher);
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloads, setReloads] = useState(0);

  // Always call the latest fetcher without making it a dependency.
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    let cancelled = false; // ignore answers that arrive after the key changed or the page closed
    setLoading(true);
    setError(null);
    fetcherRef
      .current()
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) expireSession();
        setData(null);
        setError(errorMessage(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [key, reloads, expireSession]);

  const reload = useCallback(() => setReloads((n) => n + 1), []);

  return { data, error, loading, reload };
}
