class EsimAccessError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = "EsimAccessError";
    this.code = options.code ?? null;
    this.status = options.status ?? null;
    this.details = options.details ?? null;
    this.response = options.response ?? null;
    this.cause = options.cause;
  }
}

module.exports = EsimAccessError;
