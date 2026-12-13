"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

// Loads GET `path` (pass null to skip) from the API and keeps it in state.
// Returns { data, error, loading, reload, setData }. Pass refreshMs to poll.
export function useApiData(path, { refreshMs } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) return; // nothing to load
    let ignore = false;
    const run = () =>
      api(path).then(
        (data) => !ignore && setState({ data, error: null, loading: false }),
        (err) => !ignore && setState((s) => ({ data: s.data, error: err.message, loading: false }))
      );
    run();
    const timer = refreshMs ? setInterval(run, refreshMs) : null;
    return () => {
      ignore = true;
      if (timer) clearInterval(timer);
    };
  }, [path, refreshMs, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const setData = useCallback((data) => setState({ data, error: null, loading: false }), []);
  return { ...state, reload, setData };
}
