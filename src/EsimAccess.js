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

class EsimAccess {
  constructor(config) {
    this.config = new Config(config);
    this.auth = new Auth(this.config);
    this.rateLimiter = new RateLimiter(this.config.rateLimitPerSecond);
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

  async getAllDataPackages(filters = {}) {
    this.ensureInitialized();
    return this.packagesService.getAllDataPackages(filters);
  }

  async orderProfiles(payload) {
    this.ensureInitialized();
    return this.ordersService.orderProfiles(payload);
  }

  async queryProfiles(payload) {
    this.ensureInitialized();
    return this.ordersService.queryProfiles(payload);
  }

  async cancelProfile(payload) {
    this.ensureInitialized();
    return this.ordersService.cancelProfile(payload);
  }

  async suspendProfile(payload) {
    this.ensureInitialized();
    return this.ordersService.suspendProfile(payload);
  }

  async unsuspendProfile(payload) {
    this.ensureInitialized();
    return this.ordersService.unsuspendProfile(payload);
  }

  async revokeProfile(payload) {
    this.ensureInitialized();
    return this.ordersService.revokeProfile(payload);
  }

  async queryBalance() {
    this.ensureInitialized();
    return this.balanceService.queryBalance();
  }

  async topUp(payload) {
    this.ensureInitialized();
    return this.ordersService.topUp(payload);
  }

  async setWebhook(webhookOrPayload) {
    this.ensureInitialized();
    return this.webhookService.setWebhook(webhookOrPayload);
  }

  async sendSms(payload) {
    this.ensureInitialized();
    return this.smsService.sendSms(payload);
  }

  async queryUsage(payload) {
    this.ensureInitialized();
    return this.usageService.queryUsage(payload);
  }

  async getSupportedRegions() {
    this.ensureInitialized();
    return this.locationService.getSupportedRegions();
  }
}

module.exports = EsimAccess;
