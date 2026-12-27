const { requireParameter, hasText, requireProfile } = require("./validation");
const BaseService = require("./BaseService");

class SmsService extends BaseService {
  async sendSms(payload) {
    requireProfile(payload);
    requireParameter(hasText(payload.message) && [...payload.message].length <= 500,
      "Provide a message of up to 500 characters.");
    return this.post("/api/v1/open/esim/sendSms", payload);
  }
}

module.exports = SmsService;
