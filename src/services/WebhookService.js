const EsimAccessError = require("../errors/EsimAccessError");
const BaseService = require("./BaseService");

class WebhookService extends BaseService {
  async queryWebhook() {
    return this.post("/api/v1/open/webhook/query", {});
  }

  async setWebhook(webhookOrPayload) {
    const payload =
      typeof webhookOrPayload === "string"
        ? { webhook: webhookOrPayload }
        : webhookOrPayload;

    let url;
    try {
      url = new URL(payload?.webhook);
    } catch {
      throw new EsimAccessError("Provide a valid webhook URL.", { code: "invalid_parameter" });
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new EsimAccessError("Use HTTP or HTTPS for the webhook.", { code: "invalid_parameter" });
    }
    return this.post("/api/v1/open/webhook/save", payload);
  }
}

module.exports = WebhookService;
