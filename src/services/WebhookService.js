const BaseService = require("./BaseService");

class WebhookService extends BaseService {
  async setWebhook(webhookOrPayload) {
    const payload =
      typeof webhookOrPayload === "string"
        ? { webhook: webhookOrPayload }
        : webhookOrPayload;

    return this.post("/api/v1/open/webhook/save", payload);
  }
}

module.exports = WebhookService;
