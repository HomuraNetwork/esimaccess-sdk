const EsimAccess = require("./EsimAccess");
const EsimAccessError = require("./errors/EsimAccessError");

class EsimAccessStatic {
  static async init(config) {
    this.client = new EsimAccess(config);
    await this.client.initialize();
    return this.client;
  }

  static ensureInitialized() {
    if (!this.client) {
      throw new EsimAccessError(
        "EsimAccessStatic must be initialized with init() before use.",
      );
    }
  }

  static async getAllDataPackages(filters = {}) {
    this.ensureInitialized();
    return this.client.getAllDataPackages(filters);
  }

  static async orderProfiles(payload) {
    this.ensureInitialized();
    return this.client.orderProfiles(payload);
  }

  static async queryProfiles(payload) {
    this.ensureInitialized();
    return this.client.queryProfiles(payload);
  }

  static async cancelProfile(payload) {
    this.ensureInitialized();
    return this.client.cancelProfile(payload);
  }

  static async suspendProfile(payload) {
    this.ensureInitialized();
    return this.client.suspendProfile(payload);
  }

  static async unsuspendProfile(payload) {
    this.ensureInitialized();
    return this.client.unsuspendProfile(payload);
  }

  static async revokeProfile(payload) {
    this.ensureInitialized();
    return this.client.revokeProfile(payload);
  }

  static async queryBalance() {
    this.ensureInitialized();
    return this.client.queryBalance();
  }

  static async topUp(payload) {
    this.ensureInitialized();
    return this.client.topUp(payload);
  }

  static async setWebhook(webhookOrPayload) {
    this.ensureInitialized();
    return this.client.setWebhook(webhookOrPayload);
  }

  static async sendSms(payload) {
    this.ensureInitialized();
    return this.client.sendSms(payload);
  }

  static async queryUsage(payload) {
    this.ensureInitialized();
    return this.client.queryUsage(payload);
  }

  static async getSupportedRegions() {
    this.ensureInitialized();
    return this.client.getSupportedRegions();
  }
}

module.exports = EsimAccessStatic;
