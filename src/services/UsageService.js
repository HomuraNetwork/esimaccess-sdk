const { isDeepStrictEqual } = require("node:util");
const { requireParameter, hasText } = require("./validation");
const EsimAccessError = require("../errors/EsimAccessError");
const BaseService = require("./BaseService");

function validBytes(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function matchUsage(ids, rows) {
  const matches = new Map();
  for (const row of rows) {
    const id = row?.esimTranNo;
    if (!ids.includes(id)) continue;
    if (matches.has(id) && !isDeepStrictEqual(matches.get(id), row)) matches.set(id, null);
    else matches.set(id, row);
  }
  return ids.map(id => {
    const data = matches.get(id);
    if (data && validBytes(data.dataUsage) && validBytes(data.totalData) &&
        (data.lastUpdateTime == null ||
          (typeof data.lastUpdateTime === "string" && !data.lastUpdateTime.trim()) ||
          (hasText(data.lastUpdateTime) && Number.isFinite(Date.parse(data.lastUpdateTime))))) {
      return { id, ok: true, data };
    }
    const error = new EsimAccessError("Missing, inconsistent or invalid usage record.", {
      code: "invalid_response", dispatched: true,
    });
    return { id, ok: false, error };
  });
}

class UsageService extends BaseService {
  async queryUsage(payload, admission) {
    const ids = payload.esimTranNoList;
    requireParameter(Array.isArray(ids) && ids.length >= 1 && ids.length <= 10 && Array.from(ids).every(hasText),
      "Provide 1 to 10 transaction numbers in esimTranNoList.");
    return this.httpClient.post("/api/v1/open/esim/usage/query", payload, "esimUsageList", admission);
  }

  async getUsageBulk(esimTranNos, { concurrency = 1, signal } = {}) {
    requireParameter(Array.isArray(esimTranNos) && Array.from(esimTranNos).every(hasText),
      "Provide an array of nonempty transaction numbers.");
    requireParameter(Number.isInteger(concurrency) && concurrency >= 1 && concurrency <= 8,
      "concurrency must be an integer from 1 to 8.");
    const ids = [...new Set(esimTranNos)];
    const results = new Array(ids.length);
    const config = this.httpClient.config;
    const stop = new AbortController();
    const sources = [...new Set([signal, config.signal].filter(Boolean))];
    const cancel = event => stop.abort(event.target.reason);
    const admission = {
      signal: stop.signal,
      checkReady: config.checkReady?.bind(config),
      beforeRequest: config.beforeRequest?.bind(config),
    };
    let next = 0;
    let backoff;

    const worker = async () => {
      while (!stop.signal.aborted && next < ids.length) {
        const offset = next;
        next += 10;
        const batch = ids.slice(offset, next);
        try {
          const { obj } = await this.queryUsage({ esimTranNoList: batch }, admission);
          const matched = matchUsage(batch, obj.esimUsageList);
          matched.forEach((result, i) => { results[offset + i] = result; });
        } catch (error) {
          if (stop.signal.aborted && error === stop.signal.reason) return;
          // Preserve caller guard exceptions, including their original identity.
          if (!(error instanceof EsimAccessError) ||
              (!error.dispatched && !["queue_timeout", "queue_full"].includes(error.code))) {
            stop.abort(error);
            throw error;
          }
          batch.forEach((id, i) => { results[offset + i] = { id, ok: false, error }; });
          if (error.backoffRecommended || error.retryAfterMs !== null) {
            backoff = new EsimAccessError("Usage batch deferred by provider backoff.", {
              code: "usage_deferred", retryAfterMs: Math.max(backoff?.retryAfterMs ?? 0, error.retryAfterMs ?? 1000),
            });
            backoff.backoffRecommended = true;
            stop.abort(backoff);
          }
        }
      }
    };

    try {
      for (const source of sources) {
        source.throwIfAborted();
        source.addEventListener("abort", cancel, { once: true });
      }
      const count = Math.min(concurrency, Math.ceil(ids.length / 10));
      await Promise.all(Array.from({ length: count }, worker));
      for (const source of sources) source.throwIfAborted();
      // A throttle cancels queued admissions only. Keep all completed responses.
      return { results: ids.map((id, i) => results[i] ?? { id, ok: false, error: backoff }) };
    } finally {
      for (const source of sources) source.removeEventListener("abort", cancel);
    }
  }
}

module.exports = UsageService;
