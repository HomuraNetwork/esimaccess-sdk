const EsimAccessError = require("../errors/EsimAccessError");

class Config {
  constructor(config = {}) {
    this.accessCode = config.accessCode;
    Object.defineProperty(this, "secretKey", { value: config.secretKey });
    this.signal = config.signal;
    this.baseUrl = config.baseUrl ?? "https://api.esimaccess.com";
    this.queueTimeoutMs = config.queueTimeoutMs ?? 30000;
    this.timeoutMs = config.timeoutMs ?? 30000;
    this.defaultHeaders = { ...(config.defaultHeaders ?? {}) };
    this.rateLimitPerSecond = config.rateLimitPerSecond ?? 8;
    this.checkReady = config.checkReady;
    this.beforeRequest = config.beforeRequest;

    this.validate();
    for (const name of Object.keys(this.defaultHeaders)) {
      if (/^(rt-|host$|content-(type|length)$)/i.test(name.trim())) delete this.defaultHeaders[name];
    }
    Object.freeze(this.defaultHeaders);
    Object.freeze(this);
  }

  validate() {
    if (typeof this.accessCode !== "string" || !/^[!-~]+$/.test(this.accessCode)) {
      throw new EsimAccessError("`accessCode` is required.");
    }

    if (typeof this.secretKey !== "string" || !this.secretKey.trim()) {
      throw new EsimAccessError("`secretKey` is required.");
    }

    try {
      const url = new URL(this.baseUrl);
      if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
        throw new Error();
      }
      this.baseUrl = url.origin;
    } catch {
      throw new EsimAccessError("`baseUrl` must be a valid HTTPS URL without credentials, query or fragment.");
    }

    if (![this.timeoutMs, this.queueTimeoutMs].every(n => Number.isInteger(n) && n > 0 && n <= 2147483647)) {
      throw new EsimAccessError("Timeouts must be positive 32-bit integers.");
    }

    if (
      !Number.isFinite(this.rateLimitPerSecond) ||
      this.rateLimitPerSecond < 1
    ) {
      throw new EsimAccessError(
        "`rateLimitPerSecond` must be at least 1.",
      );
    }
  }
}

module.exports = Config;
