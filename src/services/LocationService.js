const BaseService = require("./BaseService");

class LocationService extends BaseService {
  async getSupportedRegions() {
    return this.post("/api/v1/open/location/list", {}, "locationList");
  }
}

module.exports = LocationService;
