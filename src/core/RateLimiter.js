class RateLimiter {
  constructor(ratePerSecond) {
    this.intervalMs = Math.ceil(1000 / ratePerSecond);
    this.nextAvailableAt = 0;
  }

  async wait() {
    const now = Date.now();
    const scheduledAt = Math.max(now, this.nextAvailableAt);
    this.nextAvailableAt = scheduledAt + this.intervalMs;
    const delayMs = scheduledAt - now;

    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

module.exports = RateLimiter;
