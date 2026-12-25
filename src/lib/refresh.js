// Helpers for data that is reloaded by events and polling.

// Runs `task` one at a time. A task reports its own errors; one that throws anyway
// is logged here so it cannot become an unhandled rejection or drop a follow-up.
//   run()     - "make sure a load is happening": joins one already in progress.
//               For focus and visibility events, which often arrive together.
//   refresh() - "the data changed": if a load is in progress it may have read the
//               old data, so exactly one more load follows it.
export function createRefresher(task) {
  let inflight = null;
  let stale = false;
  function start() {
    inflight = (async () => {
      // Deferred, so several events dispatched in one go share the first load.
      await null;
      try {
        do {
          stale = false;
          try {
            await task();
          } catch (error) {
            console.error("Refresh failed.", error);
          }
        } while (stale);
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  }
  return {
    run: () => inflight || start(),
    refresh: () => {
      if (!inflight) return start();
      stale = true;
      return inflight;
    },
  };
}

export const REQUEST_TIMEOUT_MS = 20_000;

// Runs `request(signal)` and rejects if it has not settled within `ms`, aborting
// the signal. A task that never settles would otherwise hold its refresher, and
// every later refresh, forever. `signal` is an optional caller abort (unmount).
export async function withTimeout(request, { ms = REQUEST_TIMEOUT_MS, signal } = {}) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener("abort", abort, { once: true });
  let timer;
  try {
    return await Promise.race([
      request(controller.signal),
      new Promise((_resolve, reject) => {
        timer = setTimeout(() => {
          // Reject first, so the caller sees the timeout and not the abort.
          reject(new Error("The request timed out. Please try again."));
          controller.abort();
        }, ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

// Calls `poll` every `intervalMs` while the tab is visible and not at all while it
// is hidden. On becoming visible it polls at once if a poll is overdue, otherwise
// when the rest of the interval has passed. Returns a stop function.
export function startVisiblePolling(poll, intervalMs, doc = document) {
  let timer;
  let last = Date.now();
  function schedule() {
    clearTimeout(timer);
    if (doc.visibilityState !== "visible") return;
    timer = setTimeout(() => {
      last = Date.now();
      poll();
      schedule();
    }, Math.max(0, last + intervalMs - Date.now()));
  }
  doc.addEventListener("visibilitychange", schedule);
  schedule();
  return () => {
    clearTimeout(timer);
    doc.removeEventListener("visibilitychange", schedule);
  };
}
