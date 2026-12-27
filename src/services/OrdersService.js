const BaseService = require("./BaseService");

class OrdersService extends BaseService {
  async orderProfiles(payload) {
    return this.post("/api/v1/open/esim/order", payload);
  }

  async queryProfiles(payload) {
    return this.post("/api/v1/open/esim/query", payload, "esimList");
  }

  async cancelProfile(payload) {
    return this.post("/api/v1/open/esim/cancel", payload);
  }

  async suspendProfile(payload) {
    return this.post("/api/v1/open/esim/suspend", payload);
  }

  async unsuspendProfile(payload) {
    return this.post("/api/v1/open/esim/unsuspend", payload);
  }

  async revokeProfile(payload) {
    return this.post("/api/v1/open/esim/revoke", payload);
  }

  async topUp(payload) {
    return this.post("/api/v1/open/esim/topup", payload);
  }
}

module.exports = OrdersService;
