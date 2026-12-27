const BaseService = require("./BaseService");

class UsageService extends BaseService {
  async queryUsage(payload) {
    return this.post("/api/v1/open/esim/usage/query", payload, "esimUsageList");
  }
}

module.exports = UsageService;
