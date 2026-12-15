import { test } from "node:test";
import assert from "node:assert/strict";
import { createSlowWatch } from "./slowWatch.js";

// A fake clock: timers only fire when we say so.
function fakeTimers() {
  let next = 1;
  const pending = new Map();
  return {
    setTimer: (fn) => { pending.set(next, fn); return next++; },
    clearTimer: (id) => pending.delete(id),
    fireAll: () => { for (const [id, fn] of [...pending]) { pending.delete(id); fn(); } },
  };
}

test("a quick request never shows the message", async () => {
  const t = fakeTimers();
  const calls = [];
  const { watch } = createSlowWatch({ onChange: (v) => calls.push(v), ...t });
  assert.equal(await watch(Promise.resolve("ok")), "ok");
  assert.deepEqual(calls, []);
});

test("a request still waiting after the delay shows it, and it goes away when the request ends", async () => {
  const t = fakeTimers();
  const calls = [];
  const { watch } = createSlowWatch({ onChange: (v) => calls.push(v), ...t });
  let finish;
  const slow = watch(new Promise((ok) => (finish = ok)));
  t.fireAll(); // 4 seconds pass
  assert.deepEqual(calls, [true]);
  finish("late");
  assert.equal(await slow, "late");
  assert.deepEqual(calls, [true, false]);
});

test("it stays on until every slow request is done, and a failure still clears it", async () => {
  const t = fakeTimers();
  const calls = [];
  const { watch } = createSlowWatch({ onChange: (v) => calls.push(v), ...t });
  let finishA, failB;
  const a = watch(new Promise((ok) => (finishA = ok)));
  const b = watch(new Promise((_, no) => (failB = no)));
  t.fireAll();
  finishA(1);
  await a;
  assert.equal(calls.at(-1), true, "still waiting on the second");
  failB(new Error("network"));
  await assert.rejects(b, /network/);
  assert.equal(calls.at(-1), false);
});
