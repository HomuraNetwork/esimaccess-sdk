const { requireParameter } = require("./validation");
const BaseService = require("./BaseService");

class PackagesService extends BaseService {
  async getAllDataPackages(filters = {}) {
    if (filters.dataType !== undefined) {
      requireParameter([1, 2, "1", "2"].includes(filters.dataType), "dataType must be 1 or 2.");
    }
    return this.post("/api/v1/open/package/list", filters, "packageList");
  }
}

module.exports = PackagesService;
