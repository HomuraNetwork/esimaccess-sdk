const EsimAccessError = require("../errors/EsimAccessError");

class HttpClient {
  constructor(config, auth, rateLimiter) {
    this.config = config;
    this.auth = auth;
    this.rateLimiter = rateLimiter;
  }

  async post(path, body = {}) {
    await this.rateLimiter.wait();

    const requestContext = this.auth.createRequestContext(body);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const response = await fetch(new URL(path, this.config.baseUrl), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...this.config.defaultHeaders,
          ...requestContext.headers,
        },
        body: requestContext.requestBody,
        signal: controller.signal,
      });

      const text = await response.text();
      let payload = null;

      if (text) {
        try {
          payload = JSON.parse(text);
        } catch (error) {
          throw new EsimAccessError("Failed to parse API response as JSON.", {
            status: response.status,
            details: { body: text },
            cause: error,
          });
        }
      }

      if (!response.ok) {
        throw new EsimAccessError(
          `HTTP ${response.status} returned by eSIM Access API.`,
          {
            status: response.status,
            response: payload,
            details: { body: text },
          },
        );
      }

      if (payload && payload.success === false) {
        throw new EsimAccessError(
          payload.errorMsg ?? "eSIM Access API request failed.",
          {
            code: payload.errorCode ?? null,
            status: response.status,
            response: payload,
          },
        );
      }

      return payload;
    } catch (error) {
      if (error instanceof EsimAccessError) {
        throw error;
      }

      if (error.name === "AbortError") {
        throw new EsimAccessError("Request timed out.", {
          cause: error,
        });
      }

      throw new EsimAccessError("Network request failed.", {
        cause: error,
      });
    } finally {
      clearTimeout(timeout);
    }
  }
}

module.exports = HttpClient;
