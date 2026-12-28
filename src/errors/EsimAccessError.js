class EsimAccessError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = "EsimAccessError";
    this.code = options.code ?? null;
    this.status = options.status ?? null;
    this.requestId = options.requestId ?? null;
    this.authType = options.authType ?? null;
    this.dispatched = options.dispatched ?? false;
    this.retryAfterMs = options.retryAfterMs ?? null;
    this.backoffRecommended = this.status === 429 || String(this.code) === "900001";
    this.details = options.details ?? null;
    this.response = options.response ?? null;
    this.cause = options.cause;
  }
}

module.exports = EsimAccessError;
