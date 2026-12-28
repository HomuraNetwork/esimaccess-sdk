const { requireParameter } = require("./validation");
const BaseService = require("./BaseService");

class PackagesService extends BaseService {
  async getDayPassDiscountRules(filters = {}) {
    return this.post("/api/v1/open/discountRule/list", filters, "list");
  }

  async getAllDataPackages(filters = {}) {
    requireParameter(filters.type === undefined || ["BASE", "TOPUP"].includes(filters.type),
      "type must be BASE or TOPUP.");
    if (filters.dataType !== undefined) {
      requireParameter([1, 2, "1", "2"].includes(filters.dataType), "dataType must be 1 or 2.");
    }
    return this.post("/api/v1/open/package/list", filters, "packageList");
  }
}

module.exports = PackagesService;
