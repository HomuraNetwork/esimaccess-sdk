const EsimAccessError = require("../errors/EsimAccessError");

const { hasText } = require("../services/validation");
const { toRequestBody } = require("./Auth");

function matchesTopUp(raw, result) {
  const request = JSON.parse(raw);
  return hasText(result?.transactionId) && result.transactionId === request.transactionId &&
    hasText(result.iccid) && (!hasText(request.iccid) || result.iccid === request.iccid);
}

class HttpClient {
  constructor(config, auth, rateLimiter) {
    this.config = config;
    this.auth = auth;
    this.rateLimiter = rateLimiter;
  }

  async post(path, body = {}, listKey, admission = this.config) {
    const url = new URL(path, this.config.baseUrl);
    if (url.origin !== this.config.baseUrl) {
      throw new EsimAccessError("Unexpected API origin.", { code: "invalid_parameter" });
    }
    const raw = toRequestBody(body);
    const topup = listKey === "packageList" && JSON.parse(raw)?.type === "TOPUP";
    return this.rateLimiter.dispatch(admission, () => this.send(url, raw, listKey, topup));
  }

  async send(url, raw, listKey, topup) {
    const { requestId, headers, requestBody } = this.auth.createRequestContext(raw);
    const meta = { requestId, dispatched: true };
    const signal = AbortSignal.timeout(this.config.timeoutMs);
    let payload;
    let response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...this.config.defaultHeaders, ...headers, "RT-AuthType": "KEY_PAIR" },
        body: requestBody,
        redirect: "error",
        signal,
      });
      meta.status = response.status;
      meta.authType = response.headers.get("RT-AuthType");
      const retry = response.headers.get("Retry-After");
      if (retry) {
        const ms = /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now();
        if (Number.isSafeInteger(ms)) meta.retryAfterMs = Math.max(0, ms);
      }
      payload = await response.json();
    } catch (error) {
      if (signal.aborted || error.name === "TimeoutError") {
        throw new EsimAccessError("Request timed out.", { ...meta, code: "ETIMEDOUT" });
      }
      if (error instanceof SyntaxError) {
        throw new EsimAccessError("Invalid API response.", { ...meta, code: "invalid_response" });
      }
      throw new EsimAccessError("Network request failed.", {
        ...meta, code: error.cause?.code ?? "network_error",
      });
    }

    const failed = payload?.success === false || payload?.success === "false";
    if (!response.ok || failed) {
      const code = payload?.errorCode;
      const summary = failed ? { success: false } : {};
      // Provider messages can contain subscriber data. Keep them out of logs.
      const reason = payload?.errorMsg || payload?.errorMessage;
      if (typeof reason === "string") Object.defineProperty(summary, "errorMsg", { value: reason });
      throw new EsimAccessError("eSIM Access API request failed.", {
        ...meta, response: summary,
        code: typeof code === "string" || typeof code === "number" ? code : null,
      });
    }
    if (topup &&
        (payload?.obj === null || payload?.obj?.packageList === null)) {
      payload.obj = { ...payload.obj, packageList: [] };
    }
    if ((payload?.success !== true && payload?.success !== "true") ||
        (url.pathname === "/api/v1/open/esim/order" &&
          (typeof payload.obj?.orderNo !== "string" || !payload.obj.orderNo.trim())) ||
        (url.pathname === "/api/v1/open/esim/topup" && !matchesTopUp(raw, payload.obj)) ||
        (listKey && !Array.isArray(payload.obj?.[listKey]))) {
      throw new EsimAccessError("Invalid API response.", { ...meta, code: "invalid_response" });
    }
    payload.success = true;
    if (meta.authType) payload.authType = meta.authType;
    return payload;
  }
}

module.exports = HttpClient;
