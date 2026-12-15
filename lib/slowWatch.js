// Notices when a request to the server is taking suspiciously long. The free host puts the
// server to sleep when nobody uses it, and waking it takes up to a minute, so the first
// request after a quiet spell just hangs. `onChange(true)` fires once a request has been
// waiting for `delayMs`; `onChange(false)` when no slow request is left.
export function createSlowWatch({ onChange, delayMs = 4000, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let slow = 0;
  const report = () => onChange(slow > 0);

  // Wraps one request. Returns what the request returns, or throws what it throws.
  async function watch(promise) {
    let flagged = false;
    const timer = setTimer(() => {
      flagged = true;
      slow += 1;
      report();
    }, delayMs);
    try {
      return await promise;
    } finally {
      clearTimer(timer);
      if (flagged) {
        slow -= 1;
        report();
      }
    }
  }

  return { watch };
}
