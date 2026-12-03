import { useEffect, useState } from 'react';

/**
 * Runs an async function when `deps` change and tracks loading/error state.
 * Ignores results from outdated runs (e.g. when the user navigates quickly).
 */
export function useAsync(fn, deps) {
  const [state, setState] = useState({ loading: true, error: null, data: undefined });
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setState((s) => ({ loading: true, error: null, data: s.data }));
    fn()
      .then((data) => active && setState({ loading: false, error: null, data }))
      .catch((error) => active && setState({ loading: false, error, data: undefined }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, retryCount]);

  return { ...state, retry: () => setRetryCount((n) => n + 1) };
}
