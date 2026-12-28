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

  static async getDayPassDiscountRules(filters = {}) {
    this.ensureInitialized();
    return this.client.getDayPassDiscountRules(filters);
  }

  static async getAllDataPackages(
    locationCodeOrFilters = "",
    type = "BASE",
    packageCode = "",
    slug = "",
    iccid = "",
    dataType,
  ) {
    this.ensureInitialized();
    return this.client.getAllDataPackages(
      locationCodeOrFilters,
      type,
      packageCode,
      slug,
      iccid,
      dataType,
    );
  }

  static async getCountryPackages(countryCode) {
    this.ensureInitialized();
    return this.client.getCountryPackages(countryCode);
  }

  static async getTopupPackagesByIccid(iccid) {
    this.ensureInitialized();
    return this.client.getTopupPackagesByIccid(iccid);
  }

  static async getTopupPackagesByPackageCode(packageCode) {
    this.ensureInitialized();
    return this.client.getTopupPackagesByPackageCode(packageCode);
  }

  static async getTopupPackagesBySlug(slug) {
    this.ensureInitialized();
    return this.client.getTopupPackagesBySlug(slug);
  }

  static async listPackages(...args) {
    this.ensureInitialized();
    return this.client.listPackages(...args);
  }

  static async orderProfiles(packageInfoListOrPayload, options = {}) {
    this.ensureInitialized();
    return this.client.orderProfiles(packageInfoListOrPayload, options);
  }

  static async queryProfiles(orderNoOrPayload = "", iccid = "", pageNum = 1, pageSize = 50) {
    this.ensureInitialized();
    return this.client.queryProfiles(orderNoOrPayload, iccid, pageNum, pageSize);
  }

  static async getOrder(orderNo, iccid = "", pageNum = 1, pageSize = 50) {
    this.ensureInitialized();
    return this.client.getOrder(orderNo, iccid, pageNum, pageSize);
  }

  static async getProfile(identifier) {
    this.ensureInitialized();
    return this.client.getProfile(identifier);
  }

  static async listProfiles(...args) {
    this.ensureInitialized();
    return this.client.listProfiles(...args);
  }

  static async cancelProfile(iccidOrPayload = "", esimTranNo = "") {
    this.ensureInitialized();
    return this.client.cancelProfile(iccidOrPayload, esimTranNo);
  }

  static async suspendProfile(iccidOrPayload = "", esimTranNo = "") {
    this.ensureInitialized();
    return this.client.suspendProfile(iccidOrPayload, esimTranNo);
  }

  static async unsuspendProfile(iccidOrPayload = "", esimTranNo = "") {
    this.ensureInitialized();
    return this.client.unsuspendProfile(iccidOrPayload, esimTranNo);
  }

  static async revokeProfile(iccidOrPayload = "", esimTranNo = "") {
    this.ensureInitialized();
    return this.client.revokeProfile(iccidOrPayload, esimTranNo);
  }

  static async queryBalance() {
    this.ensureInitialized();
    return this.client.queryBalance();
  }

  static async getBalanceValue() {
    this.ensureInitialized();
    return this.client.getBalanceValue();
  }

  static async topUp(
    iccidOrPayload = "",
    packageCode = "",
    transactionId = "",
    esimTranNo = "",
    periodNum,
  ) {
    this.ensureInitialized();
    return this.client.topUp(
      iccidOrPayload,
      packageCode,
      transactionId,
      esimTranNo,
      periodNum,
    );
  }

  static async queryWebhook() {
    this.ensureInitialized();
    return this.client.queryWebhook();
  }

  static async setWebhook(webhookOrPayload) {
    this.ensureInitialized();
    return this.client.setWebhook(webhookOrPayload);
  }

  static async sendSms(esimTranNoOrPayload = "", message = "", iccid = "") {
    this.ensureInitialized();
    return this.client.sendSms(esimTranNoOrPayload, message, iccid);
  }

  static async queryUsage(esimTranNoListOrPayload = []) {
    this.ensureInitialized();
    return this.client.queryUsage(esimTranNoListOrPayload);
  }

  static async getUsageBulk(esimTranNos, options) {
    this.ensureInitialized();
    return this.client.getUsageBulk(esimTranNos, options);
  }

  static async listUsage(...args) {
    this.ensureInitialized();
    return this.client.listUsage(...args);
  }

  static async getSupportedRegions() {
    this.ensureInitialized();
    return this.client.getSupportedRegions();
  }

  static async listSupportedRegions() {
    this.ensureInitialized();
    return this.client.listSupportedRegions();
  }
}

module.exports = EsimAccessStatic;
