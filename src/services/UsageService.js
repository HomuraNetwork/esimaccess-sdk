const { requireParameter, hasText } = require("./validation");
const BaseService = require("./BaseService");

class UsageService extends BaseService {
  async queryUsage(payload) {
    const ids = payload.esimTranNoList;
    requireParameter(Array.isArray(ids) && ids.length >= 1 && ids.length <= 10 && Array.from(ids).every(hasText),
      "Provide 1 to 10 transaction numbers in esimTranNoList.");
    return this.post("/api/v1/open/esim/usage/query", payload, "esimUsageList");
  }
}

module.exports = UsageService;
