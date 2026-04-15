const BaseService = require("./BaseService");

class SmsService extends BaseService {
  async sendSms(payload) {
    return this.post("/api/v1/open/esim/sendSms", payload);
  }
}

module.exports = SmsService;
