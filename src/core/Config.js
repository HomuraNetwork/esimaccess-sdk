const EsimAccessError = require("../errors/EsimAccessError");

class Config {
  constructor(config = {}) {
    this.accessCode = config.accessCode;
    this.secretKey = config.secretKey;
    this.baseUrl = config.baseUrl ?? "https://api.esimaccess.com";
    this.timeoutMs = config.timeoutMs ?? 30000;
    this.defaultHeaders = { ...(config.defaultHeaders ?? {}) };
    this.rateLimitPerSecond = config.rateLimitPerSecond ?? 8;
    this.checkReady = config.checkReady;
    this.beforeRequest = config.beforeRequest;

    this.validate();
  }

  validate() {
    if (!this.accessCode || typeof this.accessCode !== "string") {
      throw new EsimAccessError("`accessCode` is required.");
    }

    if (!this.secretKey || typeof this.secretKey !== "string") {
      throw new EsimAccessError("`secretKey` is required.");
    }

    try {
      new URL(this.baseUrl);
    } catch {
      throw new EsimAccessError("`baseUrl` must be a valid URL.");
    }

    if (!Number.isFinite(this.timeoutMs) || this.timeoutMs <= 0) {
      throw new EsimAccessError("`timeoutMs` must be a positive number.");
    }

    if (
      !Number.isFinite(this.rateLimitPerSecond) ||
      this.rateLimitPerSecond <= 0
    ) {
      throw new EsimAccessError(
        "`rateLimitPerSecond` must be a positive number.",
      );
    }
  }
}

module.exports = Config;
