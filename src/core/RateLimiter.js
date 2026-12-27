const { setTimeout: delay } = require("node:timers/promises");

const queues = new Map();

class RateLimiter {
  constructor({ baseUrl, accessCode, rateLimitPerSecond }) {
    this.key = new URL(baseUrl).origin + "/" + accessCode;
    this.intervalMs = Math.ceil(1000 / rateLimitPerSecond);
  }

  async wait(checkReady) {
    // Serialize admission, not HTTP responses. A slow check must not
    // let queued purchases start together when it completes.
    const previous = queues.get(this.key);
    let release;
    const slot = new Promise((resolve) => { release = resolve; });
    queues.set(this.key, slot);
    try {
      if (previous) {
        const remaining = (await previous) - Date.now();
        if (remaining > 0) await delay(remaining);
      }
      if (checkReady) await checkReady();
    } finally {
      release(Date.now() + this.intervalMs);
      if (queues.get(this.key) === slot) {
        setTimeout(() => {
          if (queues.get(this.key) === slot) queues.delete(this.key);
        }, this.intervalMs).unref();
      }
    }
  }
}

module.exports = RateLimiter;
