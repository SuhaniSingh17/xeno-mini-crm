import { useState, useEffect, useCallback } from 'react';

/**
 * useApi — generic data fetching hook
 * Usage: const { data, loading, error, refetch } = useApi(() => api.customers.list())
 */
export function useApi(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      setData(result);
    } catch (err) {
      setError(err.message);
      console.error('[useApi]', err);
    } finally {
      setLoading(false);
    }
  }, deps);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

/**
 * usePoll — like useApi but re-fetches on an interval
 * Useful for watching campaign stats update in real time as callbacks arrive
 */
export function usePoll(fetcher, intervalMs = 3000, deps = []) {
  const { data, loading, error, refetch } = useApi(fetcher, deps);

  useEffect(() => {
    const interval = setInterval(refetch, intervalMs);
    return () => clearInterval(interval);
  }, [refetch, intervalMs]);

  return { data, loading, error, refetch };
}
