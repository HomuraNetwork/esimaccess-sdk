const BaseService = require("./BaseService");

class BalanceService extends BaseService {
  async queryBalance() {
    return this.post("/api/v1/open/balance/query", "");
  }
}

module.exports = BalanceService;
