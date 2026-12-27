const EsimAccessError = require("../errors/EsimAccessError");

class HttpClient {
  constructor(config, auth, rateLimiter) {
    this.config = config;
    this.auth = auth;
    this.rateLimiter = rateLimiter;
  }

  async post(path, body = {}, listKey) {
    await this.rateLimiter.wait(this.config.checkReady);
    const { requestId, headers, requestBody } = this.auth.createRequestContext(body);
    const meta = { requestId };
    const signal = AbortSignal.timeout(this.config.timeoutMs);
    let payload;
    let response;
    this.config.beforeRequest?.();
    try {
      response = await fetch(new URL(path, this.config.baseUrl), {
        method: "POST",
        headers: { "Content-Type": "application/json", ...this.config.defaultHeaders, ...headers },
        body: requestBody,
        redirect: "error",
        signal,
      });
      meta.status = response.status;
      meta.authType = response.headers.get("RT-AuthType");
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
    if (listKey === "packageList" && body.type === "TOPUP" &&
        (payload?.obj === null || payload?.obj?.packageList === null)) {
      payload.obj = { ...payload.obj, packageList: [] };
    }
    if ((payload?.success !== true && payload?.success !== "true") ||
        (listKey && !Array.isArray(payload.obj?.[listKey]))) {
      throw new EsimAccessError("Invalid API response.", { ...meta, code: "invalid_response" });
    }
    payload.success = true;
    if (meta.authType) payload.authType = meta.authType;
    return payload;
  }
}

module.exports = HttpClient;
