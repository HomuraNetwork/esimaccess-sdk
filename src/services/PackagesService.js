const BaseService = require("./BaseService");

class PackagesService extends BaseService {
  async getAllDataPackages(filters = {}) {
    return this.post("/api/v1/open/package/list", filters, "packageList");
  }
}

module.exports = PackagesService;
