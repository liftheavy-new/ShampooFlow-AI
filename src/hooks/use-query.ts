import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface QueryState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useQuery<T>(table: string, builder?: (q: any) => any, deps: unknown[] = []): QueryState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const base = supabase.from(table);
    const q = builder ? builder(base) : base.select('*');
    q.then(({ data, error }: any) => {
      if (!active) return;
      if (error) setError(error.message);
      else setError(null);
      setData(data as T);
      setLoading(false);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, nonce, ...deps]);

  return { data, loading, error, refresh: () => setNonce((n) => n + 1) };
}

export function useMultiQuery<T extends Record<string, any>>(
  queries: Record<keyof T, { table: string; builder?: (q: any) => any }>
) {
  const [data, setData] = useState<Partial<T>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const entries = Object.entries(queries) as [keyof T, { table: string; builder?: (q: any) => any }][];
    Promise.all(
      entries.map(async ([key, q]) => {
        const base = supabase.from(q.table);
        const res = q.builder ? q.builder(base) : base.select('*');
        const { data, error } = await res;
        return [key, error ? null : data, error] as const;
      })
    )
      .then((results) => {
        if (!active) return;
        const next: Partial<T> = {};
        let firstErr: string | null = null;
        for (const [k, d, e] of results) {
          next[k] = d as any;
          if (e && !firstErr) firstErr = (e as any).message;
        }
        setData(next);
        setError(firstErr);
        setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce]);

  return { data, loading, error, refresh: () => setNonce((n) => n + 1) };
}
