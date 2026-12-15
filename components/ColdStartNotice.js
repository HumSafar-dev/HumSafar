"use client";

import { useEffect, useState } from "react";

// The free host puts the server to sleep when nobody is using it, so the first request after a quiet
// spell can take up to a minute. Without this, the page would just look broken.
export default function ColdStartNotice() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const on = (e) => setSlow(!!e.detail);
    window.addEventListener("api-slow", on);
    return () => window.removeEventListener("api-slow", on);
  }, []);

  if (!slow) return null;
  return (
    <div role="status" className="bg-yellow border-b-4 border-ink px-6 py-3 font-bold text-sm">
      The server is waking up. It sleeps when nobody has used it for a while, so this first load can take up to a minute. Hang on…
    </div>
  );
}
