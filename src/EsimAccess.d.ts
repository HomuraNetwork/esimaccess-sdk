declare namespace EsimAccessSDK {
  export type JsonPrimitive = string | number | boolean | null;

  export interface JsonObject {
    [key: string]: JsonValue;
  }

  export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];

  export interface LooseObject {
    [key: string]: unknown;
  }

  export interface EsimAccessConfig {
    accessCode: string;
    secretKey: string;
    baseUrl?: string;
    timeoutMs?: number;
    defaultHeaders?: Record<string, string>;
    /** Stops queued work only. Requests already sent retain their HTTP timeout. */
    signal?: AbortSignal;
    queueTimeoutMs?: number;
    rateLimitPerSecond?: number;
    checkReady?: () => void | Promise<void>;
    beforeRequest?: () => void;
  }

  export type Config = EsimAccessConfig;

  export interface RequestHeaders {
    "RT-AccessCode": string;
    "RT-RequestID": string;
    "RT-Timestamp": string;
    "RT-Signature": string;
    [key: string]: string;
  }

  export interface RequestContext {
    timestamp: string;
    requestId: string;
    requestBody: string;
    signature: string;
    headers: RequestHeaders;
  }

  export interface EsimAccessErrorOptions {
    code?: string | number | null;
    status?: number | null;
    requestId?: string | null;
    authType?: string | null;
    dispatched?: boolean;
    retryAfterMs?: number | null;
    details?: LooseObject | null;
    response?: ApiResponse | null;
    cause?: unknown;
  }

  export interface ApiResponse<T = LooseObject> extends LooseObject {
    success?: boolean;
    errorCode?: string | number | null;
    errorMsg?: string | null;
    errorMessage?: string | null;
    authType?: string;
    obj?: T;
  }

  export interface ApiSuccessResponse<T = LooseObject> extends ApiResponse<T> {
    success: true;
  }

  export interface ApiErrorResponse<T = LooseObject> extends ApiResponse<T> {
    success: false;
  }

  export type ApiResult<T = LooseObject> = ApiSuccessResponse<T>;

  export type ListResult<T> = ApiResult<T> & { obj: T };

  export interface PaginationRequest {
    pageNum: number;
    pageSize: number;
  }

  export type CommonIdentifierRequest =
    | { iccid: string; esimTranNo?: string }
    | { esimTranNo: string; iccid?: string };

  export interface GetAllDataPackagesRequest {
    type?: "BASE" | "TOPUP";
    locationCode?: string;
    packageCode?: string;
    slug?: string;
    iccid?: string;
    dataType?: 1 | 2 | "1" | "2";
  }

  export type PackageInfo = { count: number; periodNum?: number; price?: number } &
    ({ packageCode: string; slug?: string } | { slug: string; packageCode?: string });

  export interface OrderProfilesOptions {
    transactionId: string;
    amount?: number;
  }

  export interface OrderProfilesRequest extends OrderProfilesOptions {
    packageInfoList: PackageInfo[];
  }

  export interface QueryProfilesRequest {
    esimTranNo?: string;
    orderNo?: string;
    iccid?: string;
    startTime?: string;
    endTime?: string;
    pager?: PaginationRequest;
  }

  export type CancelProfileRequest = CommonIdentifierRequest;
  export type SuspendProfileRequest = CommonIdentifierRequest;
  export type UnsuspendProfileRequest = CommonIdentifierRequest;
  export type RevokeProfileRequest = CommonIdentifierRequest;

  export type TopUpRequest = CommonIdentifierRequest & {
    transactionId: string;
    packageCode: string;
    periodNum?: string | number;
    amount?: string;
  };

  export interface SetWebhookRequest { webhook: string }
  export type WebhookInput = string | SetWebhookRequest;
  export type SendSmsRequest = CommonIdentifierRequest & { message: string };
  export interface QueryUsageRequest { esimTranNoList: string[] }

  export interface PackageDescription extends LooseObject {
    title?: string | null;
    content?: string | null;
    text?: string | null;
    description?: string | null;
    value?: string | null;
  }

  export interface NormalizedPackageDescription extends PackageDescription {
    title: string | null;
    content: string | null;
  }

  export interface DataPackage extends LooseObject {
    packageCode?: string | null;
    slug?: string | null;
    name?: string | null;
    discountRuleCode?: string | null;
    countryCode?: string | null;
    countryName?: string | null;
    validity?: number | null;
    dataAmount?: number | string;
    unit?: string;
    price?: number | null;
    retailPrice?: number | null;
    currencyCode?: string | null;
    volume?: number | null;
    smsStatus?: number | null;
    dataType?: number | null;
    duration?: number | null;
    durationUnit?: string | null;
    location?: string | null;
    favorite?: boolean;
    speed?: string | null;
    supportTopUpType?: number | null;
    activeType?: number | null;
    unusedValidTime?: number | null;
    description?: string | null;
    descriptionList?: Array<PackageDescription | string> | null;
    fupPolicy?: string | null;
    ipExport?: string | null;
    locationNetworkList?: LooseObject[] | null;
  }

  export interface DataPackageListResult extends LooseObject {
    packageList: DataPackage[];
  }

  export interface DayPassDiscountRule {
    discountRuleCode: string;
    validPeriod: { startTime: string; endTime: string };
    rewardType: 10 | 20;
    periodRuleList: Array<{
      minDays: number;
      maxDays: number;
      payRatio: number | null;
      discountAmount: number | null;
    }>;
  }

  export interface OrderResult extends LooseObject {
    orderNo?: string;
    transactionId?: string;
  }

  export interface ProfileOperationResult extends OrderResult {
    iccid?: string;
    esimTranNo?: string;
    topUpEsimTranNo?: string;
    dataType?: number | null;
    fupPolicy?: string | null;
    ac?: string | null;
    qrCodeUrl?: string | null;
    shortUrl?: string | null;
    imsi?: string;
    eid?: string;
    msisdn?: string;
    esimStatus?: string;
    smdpStatus?: string;
    expiredTime?: string;
    orderUsage?: number;
    totalVolume?: number;
    totalDuration?: number;
    packageList?: DataPackage[];
  }

  export interface TopUpResult extends ProfileOperationResult {
    transactionId: string;
    iccid: string;
  }

  export interface ProfileListResult extends LooseObject {
    esimList: ProfileOperationResult[];
    pager?: PaginationRequest & { total: number };
  }

  export interface BalanceResult extends LooseObject {
    balance?: number | string;
    currency?: string;
    availableBalance?: number | string;
  }

  export interface WebhookResult extends LooseObject {
    webhook?: string;
    callbackUrl?: string;
    url?: string;
    enabled?: boolean;
  }

  export interface SmsResult extends LooseObject {
    messageId?: string;
    status?: string;
  }

  export interface UsageResult extends LooseObject {
    esimTranNo?: string | null;
    dataUsage?: number | null;
    totalData?: number | null;
    lastUpdateTime?: string | null;
  }

  export interface BulkUsageOptions {
    concurrency?: number;
    signal?: AbortSignal;
  }

  export type BulkUsageResult =
    | { id: string; ok: true; data: UsageResult & { esimTranNo: string; dataUsage: number; totalData: number } }
    | { id: string; ok: false; error: EsimAccessError };

  export interface UsageListResult extends LooseObject {
    esimUsageList: UsageResult[];
  }

  export interface Region extends LooseObject {
    code?: string | null;
    name?: string | null;
    type?: number | null;
    subLocationList?: Region[] | null;
  }

  export interface RegionListResult extends LooseObject {
    locationList: Region[];
  }

  export interface NormalizedPackage extends DataPackage {
    slug?: string | null;
    speed?: string | null;
    activeType?: number | null;
    activationPolicy?:
      | "first-installation"
      | "first-network-connection"
      | "after-purchase"
      | null;
    unusedValidTime?: number | null;
    smsStatus?: number | null;
    smsMode?: "unsupported" | "api-and-device" | "api-only" | null;
    hasDeviceSmsAllowance?: boolean;
    description?: string | null;
    descriptionList: Array<PackageDescription | string>;
    descriptionEntries: NormalizedPackageDescription[];
    descriptionText?: string | null;
    supportTopUpType?: number | null;
    locationNetworkList: LooseObject[];
    moneyScale?: number;
    priceRaw?: number | null;
    retailPriceRaw?: number | null;
    priceAmount?: number | null;
    retailPriceAmount?: number | null;
    currency?: string | null;
    volumeBytes?: number | null;
    volumeReadable?: string | null;
    billingModel: "fixed" | "daily" | null;
    dataPolicy: "total" | "daily_speed_reduced" | "daily_cutoff" | "daily_unlimited" | null;
    supportsTopUp?: boolean;
    requiresTopUpPeriod?: boolean;
    isUnlimited?: boolean;
    packageKind?: "plan" | "topup";
    isTopupPackage?: boolean;
    fupPolicy?: string | null;
    ipExport?: string | null;
    networkNames?: string[];
    networkSummary?: string | null;
    locationCodes: string[];
    countryCodes?: string[];
  }

  export interface NormalizedRegion extends Region {
    code?: string | null;
    name?: string | null;
    type?: number | null;
    subLocationList: Region[];
    isMultiCountry?: boolean;
    isSingleCountry?: boolean;
    isSpecialCode?: boolean;
  }

  export interface NormalizedProfile extends LooseObject {
    iccid?: string | null;
    esimTranNo?: string | null;
    orderNo?: string | null;
    smdpStatus?: string | null;
    esimStatus?: string | null;
    packageCode?: string | null;
    canBeCancelled?: boolean;
    isActive?: boolean;
  }

  export interface NormalizedUsage extends UsageResult {
    remainingData?: number | null;
    totalDataReadable?: string | null;
    dataUsageReadable?: string | null;
    remainingDataReadable?: string | null;
    usageRatio?: number | null;
  }

  export interface NormalizedListResponse<T, R = LooseObject> extends ApiResponse<R> {
    obj: R;
    data: T[];
    count: number;
  }

  export interface WebhookEventContent extends LooseObject {
    orderStatus?: string;
    eid?: string;
    timestamp?: string;
    seqNumber?: number | null;
    notifyStatus?: string | null;
    totalVolume?: number;
    orderUsage?: number;
    remainVolume?: number;
    /** Bytes for DATA_USAGE, days for VALIDITY_USAGE. */
    remain?: number;
    lastUpdateTime?: string;
    totalDuration?: number;
    durationUnit?: string;
    expiredTime?: string;
    orderNo?: string;
    iccid?: string;
    esimTranNo?: string;
    transactionId?: string;
    esimStatus?: string;
    smdpStatus?: string;
    remainThreshold?: number;
  }

  export interface WebhookEventPayload extends LooseObject {
    notifyType?: string;
    eventGenerateTime?: string;
    notifyId?: string;
    content?: WebhookEventContent;
  }

  export interface ParsedWebhookEvent {
    raw: WebhookEventPayload;
    notifyType: string | undefined;
    isKnownType: boolean;
    eventGenerateTime: string | null;
    notifyId: string | null;
    content: WebhookEventContent;
    orderNo: string | null;
    iccid: string | null;
    esimTranNo: string | null;
    transactionId: string | null;
    esimStatus: string | null;
    smdpStatus: string | null;
    remainThreshold: number | null;
  }

  export const WEBHOOK_TYPES: {
    readonly CHECK_HEALTH: "CHECK_HEALTH";
    readonly ORDER_STATUS: "ORDER_STATUS";
    readonly SMDP_EVENT: "SMDP_EVENT";
    readonly ESIM_STATUS: "ESIM_STATUS";
    readonly DATA_USAGE: "DATA_USAGE";
    readonly VALIDITY_USAGE: "VALIDITY_USAGE";
  };

  export function isWebhookEventType(value: unknown): boolean;

  export function parseWebhookEvent(
    payload: WebhookEventPayload,
  ): ParsedWebhookEvent;

  export function formatMoney(value?: number | null): number | null;
  export function formatBytes(bytes?: number | null): string | null;
  export function normalizePackage(item?: DataPackage, requestType?: string): NormalizedPackage;
  export function normalizePackageListResponse(
    response: ApiResponse<DataPackageListResult> & { obj: DataPackageListResult },
    requestType?: string,
  ): NormalizedListResponse<NormalizedPackage, DataPackageListResult>;
  export function normalizeRegion(item?: Region): NormalizedRegion;
  export function normalizeRegionListResponse(
    response: ApiResponse<RegionListResult> & { obj: RegionListResult },
  ): NormalizedListResponse<NormalizedRegion, RegionListResult>;
  export function normalizeProfile(item?: LooseObject): NormalizedProfile;
  export function normalizeProfileListResponse(
    response: ApiResponse<ProfileListResult> & { obj: ProfileListResult },
  ): NormalizedListResponse<NormalizedProfile, ProfileListResult>;
  export function normalizeUsage(item?: UsageResult): NormalizedUsage;
  export function normalizeUsageResponse(
    response: ApiResponse<UsageListResult> & { obj: UsageListResult },
  ): NormalizedListResponse<NormalizedUsage, UsageListResult>;
  export function normalizeBalanceResponse(
    response?: ApiResponse,
  ): ApiResponse & {
    balance: number | string | null;
    balanceAmount: number | null;
  };

  export class EsimAccessError extends Error {
    code: string | number | null;
    status: number | null;
    requestId: string | null;
    authType: string | null;
    dispatched: boolean;
    retryAfterMs: number | null;
    backoffRecommended: boolean;
    details: LooseObject | null;
    response: ApiResponse | null;
    cause?: unknown;

    constructor(message: string, options?: EsimAccessErrorOptions);
  }

  export class EsimAccess {
    constructor(config: EsimAccessConfig);

    config: EsimAccessConfig;
    initialized: boolean;

    initialize(): Promise<this>;
    ensureInitialized(): void;

    getAllDataPackages(
      filters?: GetAllDataPackagesRequest,
    ): Promise<ListResult<DataPackageListResult>>;
    getAllDataPackages(
      locationCode?: string,
      type?: string,
      packageCode?: string,
      slug?: string,
      iccid?: string,
      dataType?: number | string,
    ): Promise<ListResult<DataPackageListResult>>;
    getCountryPackages(
      countryCode: string,
    ): Promise<ListResult<DataPackageListResult>>;
    getTopupPackagesByIccid(
      iccid: string,
    ): Promise<ListResult<DataPackageListResult>>;
    getTopupPackagesByPackageCode(
      packageCode: string,
    ): Promise<ListResult<DataPackageListResult>>;
    getTopupPackagesBySlug(
      slug: string,
    ): Promise<ListResult<DataPackageListResult>>;
    listPackages(
      ...args: unknown[]
    ): Promise<NormalizedListResponse<NormalizedPackage, DataPackageListResult>>;

    orderProfiles(
      payload: OrderProfilesRequest,
    ): Promise<ApiResult<OrderResult>>;
    orderProfiles(
      packageInfoList: PackageInfo[],
      options: OrderProfilesOptions,
    ): Promise<ApiResult<OrderResult>>;

    queryProfiles(
      payload: QueryProfilesRequest,
    ): Promise<ListResult<ProfileListResult>>;
    queryProfiles(
      orderNo?: string,
      iccid?: string,
      pageNum?: number,
      pageSize?: number,
    ): Promise<ListResult<ProfileListResult>>;
    getOrder(
      orderNo: string,
      iccid?: string,
      pageNum?: number,
      pageSize?: number,
    ): Promise<ListResult<ProfileListResult>>;
    getProfile(identifier: CommonIdentifierRequest): Promise<NormalizedProfile | null>;
    listProfiles(
      ...args: unknown[]
    ): Promise<NormalizedListResponse<NormalizedProfile, ProfileListResult>>;

    cancelProfile(
      payload: CancelProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    cancelProfile(
      iccid: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    suspendProfile(
      payload: SuspendProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    suspendProfile(
      iccid: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    unsuspendProfile(
      payload: UnsuspendProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    unsuspendProfile(
      iccid: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    revokeProfile(
      payload: RevokeProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    revokeProfile(
      iccid: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    queryBalance(): Promise<ApiResult<BalanceResult>>;
    getBalanceValue(): Promise<number | string | null>;

    topUp(payload: TopUpRequest): Promise<ApiResult<TopUpResult> & { obj: TopUpResult }>;
    topUp(
      iccid: string,
      packageCode: string,
      transactionId: string,
      esimTranNo?: string,
      periodNum?: number | string,
    ): Promise<ApiResult<TopUpResult> & { obj: TopUpResult }>;

    queryWebhook(): Promise<ApiResult<WebhookResult>>;
    getDayPassDiscountRules(filters?: { discountRuleCode?: string }): Promise<ListResult<{ list: DayPassDiscountRule[] }>>;

    setWebhook(
      webhookOrPayload: WebhookInput,
    ): Promise<ApiResult<WebhookResult>>;

    sendSms(payload: SendSmsRequest): Promise<ApiResult<SmsResult>>;
    sendSms(
      esimTranNo: string,
      message: string,
      iccid?: string,
    ): Promise<ApiResult<SmsResult>>;

    getUsageBulk(esimTranNos: readonly string[], options?: BulkUsageOptions): Promise<{ results: BulkUsageResult[] }>;
    queryUsage(payload: QueryUsageRequest): Promise<ListResult<UsageListResult>>;
    queryUsage(esimTranNoList: string[]): Promise<ListResult<UsageListResult>>;
    listUsage(...args: unknown[]): Promise<NormalizedListResponse<NormalizedUsage, UsageListResult>>;

    getSupportedRegions(): Promise<ListResult<RegionListResult>>;
    listSupportedRegions(): Promise<NormalizedListResponse<NormalizedRegion, RegionListResult>>;
  }

  export const EsimAccessStatic: Omit<EsimAccess, "config" | "initialized" | "initialize"> & {
    client?: EsimAccess;
    init(config: EsimAccessConfig): Promise<EsimAccess>;
  };
}

export = EsimAccessSDK;
