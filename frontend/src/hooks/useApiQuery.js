import { useState, useEffect, useCallback, useRef } from 'react';

export function useApiQuery(queryFn, immediate = true) {
  const queryFnRef = useRef(queryFn);

  useEffect(() => {
    queryFnRef.current = queryFn;
  }, [queryFn]);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState('');

  const execute = useCallback(async (...args) => {
    setLoading(true);
    setError('');
    try {
      const result = await queryFnRef.current(...args);
      setData(result);
      return result;
    } catch (err) {
      const msg =
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || err.message || 'Something went wrong.';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!immediate) {
      return;
    }

    let active = true;

    (async () => {
      try {
        const result = await queryFnRef.current();
        if (active) {
          setData(result);
          setError('');
        }
      } catch (err) {
        if (active) {
          const msg =
            typeof err.response?.data === 'string'
              ? err.response.data
              : err.response?.data?.message || err.message || 'Something went wrong.';
          setError(msg);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [immediate]);

  return { data, loading, error, refetch: execute };
}