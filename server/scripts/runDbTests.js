// Runs the tests that talk to MongoDB (each one uses its own throwaway hs_scratch_* database).
// They are not part of `npm test` so a normal test run never touches your cluster.
import { spawnSync } from "node:child_process";

const result = spawnSync(process.execPath, ["--test", "routes/reports.db.test.js", "routes/account.db.test.js"], {
    stdio: "inherit",
    env: { ...process.env, RUN_DB_TESTS: "1" },
});
process.exit(result.status ?? 1);
