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
    rateLimitPerSecond?: number;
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
    details?: LooseObject | null;
    response?: ApiResponse | null;
    cause?: unknown;
  }

  export interface ApiResponse<T = LooseObject> extends LooseObject {
    success?: boolean;
    errorCode?: string | number | null;
    errorMsg?: string | null;
    obj?: T;
  }

  export interface ApiSuccessResponse<T = LooseObject> extends ApiResponse<T> {
    success?: true;
  }

  export interface ApiErrorResponse<T = LooseObject> extends ApiResponse<T> {
    success: false;
  }

  export type ApiResult<T = LooseObject> = ApiResponse<T> | null;

  export interface PaginationRequest extends LooseObject {
    pageNum?: number;
    pageSize?: number;
  }

  export interface CommonIdentifierRequest extends LooseObject {
    orderNo?: string;
    iccid?: string;
    imsi?: string;
    eid?: string;
    msisdn?: string;
    phoneNumber?: string;
  }

  export interface GetAllDataPackagesRequest extends PaginationRequest {
    countryCode?: string;
    packageType?: string;
    validity?: number;
  }

  export interface OrderProfilesRequest extends CommonIdentifierRequest {
    packageCode?: string;
    packageCodes?: string[];
    transactionId?: string;
    amount?: number;
    packageInfoList?: LooseObject[];
  }

  export interface QueryProfilesRequest extends CommonIdentifierRequest {}

  export interface CancelProfileRequest extends CommonIdentifierRequest {}

  export interface SuspendProfileRequest extends CommonIdentifierRequest {}

  export interface UnsuspendProfileRequest extends CommonIdentifierRequest {}

  export interface RevokeProfileRequest extends CommonIdentifierRequest {}

  export interface TopUpRequest extends CommonIdentifierRequest {
    packageCode?: string;
    topUpPackageCode?: string;
    packageCodes?: string[];
  }

  export interface SetWebhookRequest extends LooseObject {
    webhook?: string;
    callbackUrl?: string;
    url?: string;
  }

  export type WebhookInput = string | SetWebhookRequest;

  export interface SendSmsRequest extends CommonIdentifierRequest {
    content?: string;
    message?: string;
    to?: string;
  }

  export interface QueryUsageRequest extends CommonIdentifierRequest {
    startTime?: string;
    endTime?: string;
    pageNum?: number;
    pageSize?: number;
    esimTranNoList?: string[];
  }

  export interface OrderProfilesOptions extends LooseObject {
    transactionId?: string;
    amount?: number;
  }

  export interface DataPackage extends LooseObject {
    packageCode?: string;
    packageName?: string;
    countryCode?: string;
    countryName?: string;
    validity?: number;
    dataAmount?: number | string;
    unit?: string;
  }

  export interface DataPackageListResult extends LooseObject {
    list?: DataPackage[];
    total?: number;
    pageNum?: number;
    pageSize?: number;
  }

  export interface ProfileOperationResult extends LooseObject {
    orderNo?: string;
    iccid?: string;
    imsi?: string;
    eid?: string;
    msisdn?: string;
    status?: string;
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
    iccid?: string;
    imsi?: string;
    usedData?: number | string;
    totalData?: number | string;
    remainingData?: number | string;
    unit?: string;
  }

  export interface Region extends LooseObject {
    regionCode?: string;
    regionName?: string;
    countryCode?: string;
    countryName?: string;
  }

  export interface RegionListResult extends LooseObject {
    list?: Region[];
    total?: number;
  }

  export interface WebhookEventContent extends LooseObject {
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

  export class EsimAccessError extends Error {
    code: string | number | null;
    status: number | null;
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
    ): Promise<ApiResult<DataPackageListResult>>;
    getAllDataPackages(
      locationCode?: string,
      type?: string,
      packageCode?: string,
      slug?: string,
      iccid?: string,
      dataType?: number,
    ): Promise<ApiResult<DataPackageListResult>>;

    orderProfiles(
      payload: OrderProfilesRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    orderProfiles(
      packageInfoList: LooseObject[],
      options?: OrderProfilesOptions,
    ): Promise<ApiResult<ProfileOperationResult>>;

    queryProfiles(
      payload: QueryProfilesRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    queryProfiles(
      orderNo?: string,
      iccid?: string,
      pageNum?: number,
      pageSize?: number,
    ): Promise<ApiResult<ProfileOperationResult>>;

    cancelProfile(
      payload: CancelProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    cancelProfile(
      iccid?: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    suspendProfile(
      payload: SuspendProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    suspendProfile(
      iccid?: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    unsuspendProfile(
      payload: UnsuspendProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    unsuspendProfile(
      iccid?: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    revokeProfile(
      payload: RevokeProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    revokeProfile(
      iccid?: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    queryBalance(): Promise<ApiResult<BalanceResult>>;

    topUp(payload: TopUpRequest): Promise<ApiResult<ProfileOperationResult>>;
    topUp(
      iccid?: string,
      packageCode?: string,
      transactionId?: string,
      esimTranNo?: string,
      periodNum?: number,
    ): Promise<ApiResult<ProfileOperationResult>>;

    setWebhook(
      webhookOrPayload: WebhookInput,
    ): Promise<ApiResult<WebhookResult>>;

    sendSms(payload: SendSmsRequest): Promise<ApiResult<SmsResult>>;
    sendSms(
      esimTranNo?: string,
      message?: string,
      iccid?: string,
    ): Promise<ApiResult<SmsResult>>;

    queryUsage(payload: QueryUsageRequest): Promise<ApiResult<UsageResult>>;
    queryUsage(esimTranNoList: string[]): Promise<ApiResult<UsageResult>>;

    getSupportedRegions(): Promise<ApiResult<RegionListResult>>;
  }

  export class EsimAccessStatic {
    static client?: EsimAccess;

    static init(config: EsimAccessConfig): Promise<EsimAccess>;
    static ensureInitialized(): void;

    static getAllDataPackages(
      filters?: GetAllDataPackagesRequest,
    ): Promise<ApiResult<DataPackageListResult>>;
    static getAllDataPackages(
      locationCode?: string,
      type?: string,
      packageCode?: string,
      slug?: string,
      iccid?: string,
      dataType?: number,
    ): Promise<ApiResult<DataPackageListResult>>;

    static orderProfiles(
      payload: OrderProfilesRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    static orderProfiles(
      packageInfoList: LooseObject[],
      options?: OrderProfilesOptions,
    ): Promise<ApiResult<ProfileOperationResult>>;

    static queryProfiles(
      payload: QueryProfilesRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    static queryProfiles(
      orderNo?: string,
      iccid?: string,
      pageNum?: number,
      pageSize?: number,
    ): Promise<ApiResult<ProfileOperationResult>>;

    static cancelProfile(
      payload: CancelProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    static cancelProfile(
      iccid?: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    static suspendProfile(
      payload: SuspendProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    static suspendProfile(
      iccid?: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    static unsuspendProfile(
      payload: UnsuspendProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    static unsuspendProfile(
      iccid?: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    static revokeProfile(
      payload: RevokeProfileRequest,
    ): Promise<ApiResult<ProfileOperationResult>>;
    static revokeProfile(
      iccid?: string,
      esimTranNo?: string,
    ): Promise<ApiResult<ProfileOperationResult>>;

    static queryBalance(): Promise<ApiResult<BalanceResult>>;

    static topUp(payload: TopUpRequest): Promise<ApiResult<ProfileOperationResult>>;
    static topUp(
      iccid?: string,
      packageCode?: string,
      transactionId?: string,
      esimTranNo?: string,
      periodNum?: number,
    ): Promise<ApiResult<ProfileOperationResult>>;

    static setWebhook(
      webhookOrPayload: WebhookInput,
    ): Promise<ApiResult<WebhookResult>>;

    static sendSms(payload: SendSmsRequest): Promise<ApiResult<SmsResult>>;
    static sendSms(
      esimTranNo?: string,
      message?: string,
      iccid?: string,
    ): Promise<ApiResult<SmsResult>>;

    static queryUsage(payload: QueryUsageRequest): Promise<ApiResult<UsageResult>>;
    static queryUsage(esimTranNoList: string[]): Promise<ApiResult<UsageResult>>;

    static getSupportedRegions(): Promise<ApiResult<RegionListResult>>;
  }
}

export = EsimAccessSDK;
