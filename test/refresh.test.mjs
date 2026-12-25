import assert from "node:assert/strict";
import test from "node:test";
import { createRefresher, startVisiblePolling, withTimeout } from "../src/lib/refresh.js";

const flush = () => new Promise((resolve) => setImmediate(resolve));

function deferredTask() {
  const pending = [];
  let calls = 0;
  const task = () => {
    calls += 1;
    return new Promise((resolve) => pending.push(resolve));
  };
  return { task, finish: async () => { pending.shift()(); await flush(); }, calls: () => calls };
}

test("events arriving together or during a load share it", async () => {
  const { task, finish, calls } = deferredTask();
  const refresher = createRefresher(task);
  refresher.run();
  refresher.run();
  await flush();
  refresher.run();
  await finish();
  assert.equal(calls(), 1);
  refresher.run();
  await flush();
  assert.equal(calls(), 2);
});

test("an update during a load causes exactly one more load", async () => {
  const { task, finish, calls } = deferredTask();
  const refresher = createRefresher(task);
  refresher.run();
  await flush();
  refresher.refresh();
  refresher.refresh();
  await finish();
  assert.equal(calls(), 2);
  await finish();
  assert.equal(calls(), 2);
});

test("updates dispatched in one go cause one load", async () => {
  const { task, finish, calls } = deferredTask();
  const refresher = createRefresher(task);
  refresher.refresh();
  refresher.refresh();
  await flush();
  await finish();
  assert.equal(calls(), 1);
});

test("polling stops while hidden and catches up when visible", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  let listener;
  const doc = {
    visibilityState: "visible",
    addEventListener: (_name, fn) => { listener = fn; },
    removeEventListener: () => { listener = null; },
  };
  const show = (state) => { doc.visibilityState = state; listener(); };
  let polls = 0;
  const stop = startVisiblePolling(() => { polls += 1; }, 30_000, doc);

  t.mock.timers.tick(30_000);
  assert.equal(polls, 1);
  show("hidden");
  t.mock.timers.tick(300_000);
  assert.equal(polls, 1);
  show("visible");
  t.mock.timers.tick(0);
  assert.equal(polls, 2);
  // A quick tab switch does not add a request.
  show("hidden");
  t.mock.timers.tick(5_000);
  show("visible");
  t.mock.timers.tick(0);
  assert.equal(polls, 2);
  t.mock.timers.tick(25_000);
  assert.equal(polls, 3);
  stop();
  t.mock.timers.tick(60_000);
  assert.equal(polls, 3);
});

test("a hung request times out, is aborted, and the queued and later loads still run", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const signals = [];
  const errors = [];
  let results = 0;
  const refresher = createRefresher(async () => {
    try {
      await withTimeout((signal) => {
        signals.push(signal);
        // The first request never settles, even when aborted.
        return signals.length === 1 ? new Promise(() => {}) : Promise.resolve();
      });
      results += 1;
    } catch (error) {
      errors.push(error.message);
    }
  });
  refresher.run();
  await flush();
  refresher.refresh();
  refresher.run();
  t.mock.timers.tick(19_999);
  await flush();
  assert.equal(signals.length, 1);
  t.mock.timers.tick(1);
  await flush();
  assert.equal(signals[0].aborted, true);
  assert.deepEqual(errors, ["The request timed out. Please try again."]);
  assert.equal(signals.length, 2);
  assert.equal(results, 1);
  refresher.run();
  await flush();
  assert.equal(results, 2);
});

test("a settled request leaves no timer and ignores later aborts", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const caller = new AbortController();
  let inner;
  const value = await withTimeout(async (signal) => { inner = signal; return 7; }, { signal: caller.signal });
  assert.equal(value, 7);
  t.mock.timers.tick(60_000);
  caller.abort();
  assert.equal(inner.aborted, false);
});

test("a caller abort reaches the request", async () => {
  const caller = new AbortController();
  const pending = withTimeout(
    (signal) => new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("aborted")))),
    { signal: caller.signal },
  );
  caller.abort();
  await assert.rejects(pending, /aborted/);
});

test("a task that throws does not reject run() or drop the queued load", async (t) => {
  t.mock.method(console, "error", () => {});
  let calls = 0;
  const refresher = createRefresher(async () => {
    calls += 1;
    if (calls === 1) throw new Error("boom");
  });
  const done = refresher.run();
  await null;
  refresher.refresh();
  await done;
  assert.equal(calls, 2);
});
