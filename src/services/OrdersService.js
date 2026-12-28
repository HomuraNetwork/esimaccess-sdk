const { requireParameter, hasText, requireProfile } = require("./validation");
const BaseService = require("./BaseService");

class OrdersService extends BaseService {
  async orderProfiles(payload) {
    const { transactionId, packageInfoList } = payload;
    requireParameter(hasText(transactionId) && [...transactionId].length <= 50, "Provide a transactionId of up to 50 characters.");
    requireParameter(Array.isArray(packageInfoList) && packageInfoList.length, "Provide a non-empty packageInfoList.");
    requireParameter(payload.amount === undefined || (Number.isSafeInteger(payload.amount) && payload.amount >= 0),
      "amount must be a non-negative integer.");
    let total = 0;
    for (const item of packageInfoList) {
      requireParameter(hasText(item?.packageCode) || hasText(item?.slug), "Provide packageCode or slug.");
      requireParameter(Number.isInteger(item.count) && item.count > 0, "count must be a positive integer.");
      requireParameter(item.price === undefined || (Number.isSafeInteger(item.price) && item.price >= 0),
        "price must be a non-negative integer.");
      total += item.count;
      if (item.periodNum !== undefined) {
        requireParameter(Number.isInteger(item.periodNum) && item.periodNum >= 1 && item.periodNum <= 365,
          "periodNum must be an integer from 1 to 365.");
      }
    }
    requireParameter(total <= 30, "Order at most 30 profiles per batch.");
    return this.post("/api/v1/open/esim/order", payload);
  }

  async queryProfiles(payload) {
    const { pager = { pageNum: 1, pageSize: 50 } } = payload;
    requireParameter(Number.isInteger(pager?.pageNum) && pager.pageNum >= 1 && pager.pageNum <= 10000,
      "pageNum must be an integer from 1 to 10000.");
    requireParameter(Number.isInteger(pager?.pageSize) && pager.pageSize >= 5 && pager.pageSize <= 500,
      "pageSize must be an integer from 5 to 500.");
    return this.post("/api/v1/open/esim/query", { ...payload, pager }, "esimList");
  }

  async cancelProfile(payload) {
    requireProfile(payload);
    return this.post("/api/v1/open/esim/cancel", payload);
  }

  async suspendProfile(payload) {
    requireProfile(payload);
    return this.post("/api/v1/open/esim/suspend", payload);
  }

  async unsuspendProfile(payload) {
    requireProfile(payload);
    return this.post("/api/v1/open/esim/unsuspend", payload);
  }

  async revokeProfile(payload) {
    requireProfile(payload);
    return this.post("/api/v1/open/esim/revoke", payload);
  }

  async topUp(payload) {
    requireProfile(payload);
    requireParameter(hasText(payload.transactionId), "Provide transactionId.");
    requireParameter(hasText(payload.packageCode), "Provide packageCode.");
    if (payload.periodNum !== undefined) {
      const days = payload.periodNum;
      requireParameter((Number.isInteger(days) || (typeof days === "string" && /^[1-9][0-9]{0,2}$/.test(days)))
        && days >= 1 && days <= 365, "periodNum must be an integer from 1 to 365.");
      payload = { ...payload, periodNum: String(days) };
    }
    return this.post("/api/v1/open/esim/topup", payload);
  }
}

module.exports = OrdersService;
