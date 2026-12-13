"use client";

import { useEffect, useState } from "react";
import StatCard from "./brutal/StatCard";
import { apiPublic } from "@/lib/api";

// The three numbers on the landing page, straight from the API.
// While loading (or if the API is down) the cards keep their "connecting" bars.
export default function LiveStats() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let ignore = false;
    apiPublic("/stats").then(
      (s) => !ignore && setStats(s),
      () => {}
    );
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <>
      <StatCard label="active requests" value={stats?.activeRequests ?? null} color="blue" rotate={-4} barColor="yellow" index={0} />
      <StatCard label="matched groups" value={stats?.matchedGroups ?? null} color="yellow" rotate={3} barColor="blue" index={1} />
      <StatCard
        label="estimated ₹ saved"
        value={stats ? stats.savedRupees.toLocaleString("en-IN") : null}
        color="pink"
        rotate={-6}
        barColor="black"
        index={2}
      />
    </>
  );
}
