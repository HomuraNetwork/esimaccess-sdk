const { requireParameter, hasText, requireProfile } = require("./services/validation");
const Config = require("./core/Config");
const { Auth } = require("./core/Auth");
const HttpClient = require("./core/HttpClient");
const RateLimiter = require("./core/RateLimiter");
const PackagesService = require("./services/PackagesService");
const OrdersService = require("./services/OrdersService");
const BalanceService = require("./services/BalanceService");
const WebhookService = require("./services/WebhookService");
const SmsService = require("./services/SmsService");
const UsageService = require("./services/UsageService");
const LocationService = require("./services/LocationService");
const EsimAccessError = require("./errors/EsimAccessError");
const {
  normalizePackageListResponse,
  normalizeRegionListResponse,
  normalizeProfileListResponse,
  normalizeUsageResponse,
  normalizeBalanceResponse,
} = require("./helpers/normalize");

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function withDefinedValues(input) {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  );
}

class EsimAccess {
  constructor(config) {
    this.config = new Config(config);
    this.auth = new Auth(this.config);
    this.rateLimiter = new RateLimiter(this.config);
    this.httpClient = new HttpClient(this.config, this.auth, this.rateLimiter);
    this.initialized = false;
  }

  async initialize() {
    this.packagesService = new PackagesService(this.httpClient);
    this.ordersService = new OrdersService(this.httpClient);
    this.balanceService = new BalanceService(this.httpClient);
    this.webhookService = new WebhookService(this.httpClient);
    this.smsService = new SmsService(this.httpClient);
    this.usageService = new UsageService(this.httpClient);
    this.locationService = new LocationService(this.httpClient);
    this.initialized = true;

    return this;
  }

  ensureInitialized() {
    if (!this.initialized) {
      throw new EsimAccessError(
        "EsimAccess client must be initialized before use.",
      );
    }
  }

  async getDayPassDiscountRules(filters = {}) {
    this.ensureInitialized();
    return this.packagesService.getDayPassDiscountRules(filters);
  }

  async getAllDataPackages(
    locationCodeOrFilters = "",
    type = "BASE",
    packageCode = "",
    slug = "",
    iccid = "",
    dataType,
  ) {
    this.ensureInitialized();

    // Most public methods accept either ergonomic positional args or
    // a raw API payload so callers can drop down to the official wire format.
    const filters = isPlainObject(locationCodeOrFilters)
      ? locationCodeOrFilters
      : withDefinedValues({
          locationCode: locationCodeOrFilters,
          type,
          packageCode,
          slug,
          iccid,
          dataType,
        });

    return this.packagesService.getAllDataPackages(filters);
  }

  async getCountryPackages(countryCode) {
    return this.getAllDataPackages(countryCode);
  }

  async getTopupPackagesByIccid(iccid) {
    requireParameter(hasText(iccid), "Provide iccid.");
    return this.getAllDataPackages("", "TOPUP", "", "", iccid);
  }

  async getTopupPackagesByPackageCode(packageCode) {
    requireParameter(hasText(packageCode), "Provide packageCode.");
    return this.getAllDataPackages("", "TOPUP", packageCode);
  }

  async getTopupPackagesBySlug(slug) {
    requireParameter(hasText(slug), "Provide slug.");
    return this.getAllDataPackages("", "TOPUP", "", slug);
  }

  async listPackages(...args) {
    // Normalized helpers keep the original response fields while adding a
    // flattened `data` array and derived fields that are easier to consume.
    const response = await this.getAllDataPackages(...args);
    const type = isPlainObject(args[0]) ? args[0].type : args[1];
    return normalizePackageListResponse(response, type);
  }

  async orderProfiles(packageInfoListOrPayload, options = {}) {
    this.ensureInitialized();

    const payload = isPlainObject(packageInfoListOrPayload)
      ? packageInfoListOrPayload
      : withDefinedValues({
          transactionId: options.transactionId,
          amount: options.amount,
          packageInfoList: packageInfoListOrPayload,
        });

    return this.ordersService.orderProfiles(payload);
  }

  async queryProfiles(orderNoOrPayload = "", iccid = "", pageNum = 1, pageSize = 50) {
    this.ensureInitialized();

    const payload = isPlainObject(orderNoOrPayload)
      ? orderNoOrPayload
      : withDefinedValues({
          orderNo: orderNoOrPayload,
          iccid,
          pager: {
            pageNum,
            pageSize,
          },
        });

    return this.ordersService.queryProfiles(payload);
  }

  async getOrder(orderNo, iccid = "", pageNum = 1, pageSize = 50) {
    return this.queryProfiles(orderNo, iccid, pageNum, pageSize);
  }

  async getProfile(identifier) {
    requireProfile(identifier);
    const { iccid, esimTranNo } = identifier;
    const { data } = await this.listProfiles({ iccid, esimTranNo });
    // ICCIDs can be reused. Never select the first of several matches.
    const matches = data.filter((profile) =>
      (!iccid || profile.iccid === iccid) && (!esimTranNo || profile.esimTranNo === esimTranNo));
    return matches.length === 1 ? matches[0] : null;
  }

  async listProfiles(...args) {
    const response = await this.queryProfiles(...args);
    return normalizeProfileListResponse(response);
  }

  async cancelProfile(iccidOrPayload = "", esimTranNo = "") {
    this.ensureInitialized();

    const payload = isPlainObject(iccidOrPayload)
      ? iccidOrPayload
      : withDefinedValues({
          iccid: iccidOrPayload,
          esimTranNo,
        });

    return this.ordersService.cancelProfile(payload);
  }

  async suspendProfile(iccidOrPayload = "", esimTranNo = "") {
    this.ensureInitialized();

    const payload = isPlainObject(iccidOrPayload)
      ? iccidOrPayload
      : withDefinedValues({
          iccid: iccidOrPayload,
          esimTranNo,
        });

    return this.ordersService.suspendProfile(payload);
  }

  async unsuspendProfile(iccidOrPayload = "", esimTranNo = "") {
    this.ensureInitialized();

    const payload = isPlainObject(iccidOrPayload)
      ? iccidOrPayload
      : withDefinedValues({
          iccid: iccidOrPayload,
          esimTranNo,
        });

    return this.ordersService.unsuspendProfile(payload);
  }

  async revokeProfile(iccidOrPayload = "", esimTranNo = "") {
    this.ensureInitialized();

    const payload = isPlainObject(iccidOrPayload)
      ? iccidOrPayload
      : withDefinedValues({
          iccid: iccidOrPayload,
          esimTranNo,
        });

    return this.ordersService.revokeProfile(payload);
  }

  async queryBalance() {
    this.ensureInitialized();
    return this.balanceService.queryBalance();
  }

  async getBalanceValue() {
    const response = await this.queryBalance();
    return normalizeBalanceResponse(response).balance;
  }

  async topUp(
    iccidOrPayload = "",
    packageCode = "",
    transactionId = "",
    esimTranNo = "",
    periodNum,
  ) {
    this.ensureInitialized();

    const payload = isPlainObject(iccidOrPayload)
      ? iccidOrPayload
      : withDefinedValues({
          iccid: iccidOrPayload,
          packageCode,
          transactionId,
          esimTranNo,
          periodNum,
        });

    return this.ordersService.topUp(payload);
  }

  async queryWebhook() {
    this.ensureInitialized();
    return this.webhookService.queryWebhook();
  }

  async setWebhook(webhookOrPayload) {
    this.ensureInitialized();
    return this.webhookService.setWebhook(webhookOrPayload);
  }

  async sendSms(esimTranNoOrPayload = "", message = "", iccid = "") {
    this.ensureInitialized();

    const payload = isPlainObject(esimTranNoOrPayload)
      ? esimTranNoOrPayload
      : withDefinedValues({
          esimTranNo: esimTranNoOrPayload,
          message,
          iccid,
        });

    return this.smsService.sendSms(payload);
  }

  async queryUsage(esimTranNoListOrPayload = []) {
    this.ensureInitialized();

    const payload = isPlainObject(esimTranNoListOrPayload)
      ? esimTranNoListOrPayload
      : {
          esimTranNoList: esimTranNoListOrPayload,
        };

    return this.usageService.queryUsage(payload);
  }

  async getUsageBulk(esimTranNos, options) {
    this.ensureInitialized();
    return this.usageService.getUsageBulk(esimTranNos, options);
  }

  async listUsage(...args) {
    const response = await this.queryUsage(...args);
    return normalizeUsageResponse(response);
  }

  async getSupportedRegions() {
    this.ensureInitialized();
    return this.locationService.getSupportedRegions();
  }

  async listSupportedRegions() {
    const response = await this.getSupportedRegions();
    return normalizeRegionListResponse(response);
  }
}

module.exports = EsimAccess;
