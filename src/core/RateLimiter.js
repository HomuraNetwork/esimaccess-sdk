const { performance } = require("node:perf_hooks");
const { setTimeout: delay } = require("node:timers/promises");
const EsimAccessError = require("../errors/EsimAccessError");

const queues = new Map();

class RateLimiter {
  constructor({ baseUrl, accessCode, rateLimitPerSecond, queueTimeoutMs }) {
    this.key = new URL(baseUrl).origin + "/" + accessCode;
    this.intervalMs = Math.ceil(1000 / Math.min(8, rateLimitPerSecond));
    this.timeout = queueTimeoutMs;
  }

  async dispatch(config, send) {
    config.signal?.throwIfAborted();
    const state = queues.get(this.key) ?? { next: 0, pending: new Set() };
    if (state.pending.size >= 256) {
      throw new EsimAccessError("Request queue full.", { code: "queue_full" });
    }
    queues.set(this.key, state);
    const queued = state.pending.size > 0;
    let release;
    const slot = new Promise(resolve => { release = resolve; });
    state.pending.add(release);
    const deadline = performance.now() + this.timeout;
    const timeout = new EsimAccessError("Request queue timed out.", { code: "queue_timeout" });
    let timer, abort;
    const expired = new Promise(resolve => {
      abort = () => resolve({ error: config.signal.reason });
      config.signal?.addEventListener("abort", abort, { once: true });
      timer = setTimeout(() => resolve({ error: timeout }), this.timeout);
    });
    // An abort may occur synchronously, even when no waiter is active.
    const waitFor = async work => {
      const stopped = await Promise.race([Promise.resolve(work).then(() => null), expired]);
      if (stopped) throw stopped.error;
    };
    try {
      if (queued) await waitFor(slot);
      while (state.next > performance.now()) {
        await waitFor(delay(Math.ceil(state.next - performance.now())));
      }
      config.signal?.throwIfAborted();
      if (config.checkReady) await waitFor(config.checkReady());
      config.signal?.throwIfAborted();
      if (performance.now() >= deadline) throw timeout;
      const guard = config.beforeRequest?.();
      if (guard?.then) await waitFor(guard);
      config.signal?.throwIfAborted();
      if (performance.now() >= deadline) throw timeout;
      config.signal?.removeEventListener("abort", abort);
      // send signs and invokes fetch synchronously. Release without waiting for I/O.
      const response = send();
      state.next = performance.now() + this.intervalMs;
      return response;
    } finally {
      clearTimeout(timer);
      config.signal?.removeEventListener("abort", abort);
      const first = state.pending.values().next().value === release;
      state.pending.delete(release);
      if (first) state.pending.values().next().value?.();
      if (!state.pending.size) {
        setTimeout(() => {
          if (!state.pending.size && state.next <= performance.now() && queues.get(this.key) === state) {
            queues.delete(this.key);
          }
        }, Math.max(1, Math.ceil(state.next - performance.now()) + 1)).unref();
      }
    }
  }
}

module.exports = RateLimiter;
