# @homuranetwork/esimaccess-sdk

A server-side Node.js client for the [eSIM Access reseller API](https://docs.esimaccess.com/).
It signs requests, spaces them out and provides TypeScript declarations for
all 15 REST endpoints below. It has no runtime dependencies.

HomuraNetwork maintains this unofficial SDK independently. It is not affiliated
with or endorsed by eSIM Access.

## Install and read your balance

Use Node.js 18 or newer. Install directly from GitHub with

```sh
npm install github:HomuraNetwork/esimaccess-sdk
```

Once published on npm, install with `npm install @homuranetwork/esimaccess-sdk`.

Set `ESIMACCESS_ACCESS_CODE` and `ESIMACCESS_SECRET_KEY` in your server
environment. Keep both out of browser bundles and logs. Save this read-only
example as `balance.cjs` and run `node balance.cjs`.

```js
const { EsimAccess, EsimAccessError, formatMoney } = require("@homuranetwork/esimaccess-sdk");

async function main() {
  const client = await new EsimAccess({
    accessCode: process.env.ESIMACCESS_ACCESS_CODE,
    secretKey: process.env.ESIMACCESS_SECRET_KEY,
  }).initialize();

  const raw = await client.getBalanceValue();
  if (typeof raw !== "number") throw new Error("Missing balance");
  console.log("USD", formatMoney(raw));
}

main().catch((error) => {
  if (error instanceof EsimAccessError) {
    console.error(error.status, error.code, error.requestId);
  } else {
    console.error("Could not read the balance");
  }
  process.exitCode = 1;
});
```

The API represents USD in units of 0.0001. A balance of `10000` means USD 1.
Keep integer values for order price checks. Use `formatMoney` for display.

The remaining examples run inside an async function with an initialized
`client`. Each method also works on `EsimAccessStatic` after
`await EsimAccessStatic.init(config)`. The static client shares one account
across callers. Use separate instances for multiple accounts.

## Find a plan

```js
const passes = await client.listPackages({
  locationCode: "CN",
  type: "BASE",
  dataType: 2,
});

for (const plan of passes.data) {
  console.log(plan.slug, plan.dataPolicy, plan.priceAmount, plan.supportsTopUp);
}
```

`getAllDataPackages(filters)` returns the supplier's `obj.packageList`.
`listPackages(filters)` keeps that list and adds `data` and `count`.
Normalized items include `priceRaw`, `priceAmount`, `volumeReadable`,
`activationPolicy`, `networkNames`, `ipExport` and `fupPolicy`.

| Query filter | Returned dataType | Normalized dataPolicy |
| --- | --- | --- |
| 1 | 1 | total |
| 2 | 2 | daily_speed_reduced |
| 2 | 3 | daily_cutoff |
| 2 | 4 | daily_unlimited |

Successful TOPUP queries with a null `obj` or `packageList` return an empty package list. BASE queries reject these responses.

Read `supportTopUpType` on the **base plan** independently of the data policy.
Values 2 and 3 enable `supportsTopUp`. Value 3 also sets
`requiresTopUpPeriod`. A product returned by a TOPUP query can itself have
`supportsTopUp: false`. That field describes whether it accepts further top-ups.

### Check supplier discounts

```js
const rules = await client.getDayPassDiscountRules({
  discountRuleCode: "UNLIMITED_PLAN_DISC",
});
for (const rule of rules.obj.list) {
  console.log(rule.validPeriod, rule.rewardType, rule.periodRuleList);
}
```

Use the package's `discountRuleCode`, or omit the argument to list all rules.
Check the validity window and the tier's `minDays` and `maxDays`. Reward type
10 uses a fixed `discountAmount`. Type 20 uses a `payRatio` such as 0.96 for
4% off. The SDK leaves retail pricing to your application.

## Buy and retrieve a profile

**Calling the function below places a paid order.** Persist a unique
`transactionId` for each purchase before calling the supplier. Use up to
50 characters. Each batch can contain 1–30 profiles in total.

```js
async function buyDayPass(client, slug, transactionId) {
  const order = await client.orderProfiles({
    transactionId,
    packageInfoList: [{ slug, count: 1, periodNum: 7 }],
  });
  return order.obj?.orderNo;
}
```

Use a slug or package code. Omit `periodNum` for a fixed plan. For a Day Pass,
send an integer from 1 to 365. You can supply an integer `price` per item and
an `amount` for the order to have the supplier check the cost.

Save the returned `orderNo`. Allocation is asynchronous. After the
`ORDER_STATUS` notification, retrieve the existing order. If its reference
is missing or the purchase timed out, reconcile the transaction before
attempting another purchase.

```js
async function findProfiles(client, orderNo) {
  if (!orderNo) throw new Error("Missing supplier order number");
  const result = await client.listProfiles({ orderNo });
  return result.data;
}
```

`queryProfiles` returns `obj.esimList` and pagination in `obj.pager`. It accepts
`orderNo`, `esimTranNo`, `iccid`, `startTime`, `endTime` and `pager`. The default page is 1
with 50 results. Valid page numbers are 1–10000 and page sizes are 5–500.
Protect activation codes, QR links and card identifiers as subscriber data.

## Extend a Day Pass

[Day Pass top-ups](https://esimaccess.com/boost-unlimited-fup-plan-sales-with-top-up-feature/)
must match the original SKU exactly. For example, keep the `_1Mbps` suffix
on `CN_1_Daily_1Mbps`. Base and top-up package codes can differ. Use the
original slug in the top-up request's `packageCode` field.

**This example charges the supplier account** when it finds a matching offer.
Use the original profile's `esimTranNo` and a new transaction ID for the extension.

```js
async function extendPass(client, iccid, esimTranNo, originalSlug, transactionId) {
  const offers = await client.listPackages({ type: "TOPUP", iccid });
  if (!offers.data.some(offer => offer.slug === originalSlug)) {
    throw new Error("No matching extension available");
  }
  return client.topUp({
    esimTranNo,
    packageCode: originalSlug,
    transactionId,
    periodNum: 2,
  });
}
```

The SDK sends extension days as a string (`"2"`). The range is 1–365.
For a standard top-up, use the compatible top-up package and omit the period.

## Manage service and refunds

Each action accepts `{ esimTranNo }` or `{ iccid }`. Prefer the profile transaction
number. These operations change service at the supplier.

| Method | Effect | Financial impact |
| --- | --- | --- |
| suspendProfile | Pause data service | No refund |
| unsuspendProfile | Restore paused service | No refund |
| cancelProfile | Return an eligible unused profile before installation | Supplier credits the reseller balance on success |
| revokeProfile | Permanently close an active profile and remove its plan | No refund |

For cancellation, check `esimStatus === "GOT_RESOURCE"` and
`smdpStatus === "RELEASED"`. If supplied, `orderUsage` must be zero. The normalized profile exposes this check as
`canBeCancelled`. The supplier makes the final decision. Refunding the end
customer is a separate payment operation.

A successful top-up must return the submitted `transactionId` and a nonempty
`iccid` matching the card if one was supplied. Older responses may omit
`topUpEsimTranNo`. Missing or inconsistent confirmation yields `invalid_response`
with `dispatched: true`. Reconcile before attempting another purchase.

## Usage, SMS and webhooks

- If you only have an ICCID, call `await client.getProfile({ iccid })` first.
  It returns a single matching profile or `null` for no match or ambiguous
  results. Use the profile’s `esimTranNo` for usage queries.
- `listUsage([esimTranNo])` accepts 1–10 transaction numbers. Each item includes
  `dataUsage`, `totalData`, `remainingData` in bytes and `lastUpdateTime`.
  Supplier updates can lag by 2–3 hours.
- `sendSms({ esimTranNo, message })` sends up to 500 characters to a supported
  installed profile. API delivery support alone does not imply a device SMS allowance.
- `queryWebhook()` reads the current configuration. Inspect the supplier's
  `obj` in a controlled environment. Its exact shape has not been verified live.
- `setWebhook("https://example.com/events")` changes the account's delivery URL.

```js
const { parseWebhookEvent, WEBHOOK_TYPES } = require("@homuranetwork/esimaccess-sdk");

function handleNotification(body) {
  const event = parseWebhookEvent(body);
  if (event.notifyType === WEBHOOK_TYPES.ORDER_STATUS) return event.orderNo;
  return null;
}
```

The parser recognizes CHECK_HEALTH, ORDER_STATUS, ESIM_STATUS, SMDP_EVENT,
DATA_USAGE and VALIDITY_USAGE. Unknown types have `isKnownType: false`.
Read event-specific fields from `event.content`. For example, `remain` is in
bytes for DATA_USAGE and days for VALIDITY_USAGE. Use `expiredTime` for the
exact cutoff. SMDP_EVENT can include a null `seqNumber`.
The parser only extracts fields. Verify the sender and deduplicate notifications
by `notifyId` in your application.

### Bulk usage

Both the initialized client and `EsimAccessStatic` provide
`getUsageBulk(esimTranNos, { concurrency = 1, signal } = {})`.

```js
const { results } = await client.getUsageBulk(transactionNumbers, { concurrency: 2 });
for (const result of results) {
  if (result.ok) {
    const { dataUsage, totalData, lastUpdateTime } = result.data;
    // Associate these bytes and the provider timestamp with result.id.
  } else {
    const { code, dispatched, retryAfterMs } = result.error;
    // Keep the previous observation and decide when to schedule a new read.
  }
}
```

- Supply an array of nonblank strings. Invalid input rejects before dispatch.
  An empty array returns no results. Exact duplicates collapse in first-seen order.
- Each request contains up to 10 IDs. Concurrency limits in-flight batches per
  call (1–8). All requests still use the shared account dispatch queue.
  `queryUsage` and `listUsage` retain their 1–10 ID limit.
- Each success contains one raw usage record matched by exact `esimTranNo`.
  Unknown IDs are ignored. Missing records, conflicting duplicates and invalid
  byte counts produce a per-ID `EsimAccessError`. Identical repeats are accepted.
- A failed batch yields errors for its IDs without retrying. HTTP 429, provider
  900001 or a failure with Retry-After stops unsent work in this call. In-flight
  batches finish. Deferred IDs have code `usage_deferred`, `dispatched: false`
  and a retry delay hint (one second if absent). No shared cooldown is imposed
  on unrelated calls. Schedule future reads in the application.
- A guard exception or client/call signal cancellation rejects the bulk call
  with the original reason. Queued work stops. HTTP requests already started
  keep their own timeout. Provider usage can lag by 2–3 hours. The SDK stores
  no usage history and sets no refresh schedule.

## Endpoint reference

All paths use POST under `https://api.esimaccess.com/api/v1/open`.

| Path | SDK method | Related helpers |
| --- | --- | --- |
| /package/list | getAllDataPackages | listPackages, getCountryPackages, getTopupPackagesByIccid, getTopupPackagesBySlug, getTopupPackagesByPackageCode |
| /discountRule/list | getDayPassDiscountRules | |
| /esim/order | orderProfiles | |
| /esim/query | queryProfiles | getOrder, getProfile, listProfiles |
| /esim/topup | topUp | |
| /esim/suspend | suspendProfile | |
| /esim/unsuspend | unsuspendProfile | |
| /esim/cancel | cancelProfile | |
| /esim/revoke | revokeProfile | |
| /esim/usage/query | queryUsage | listUsage, getUsageBulk |
| /esim/sendSms | sendSms | |
| /balance/query | queryBalance | getBalanceValue |
| /location/list | getSupportedRegions | listSupportedRegions |
| /webhook/query | queryWebhook | |
| /webhook/save | setWebhook | |

## Request handling

The SDK signs the exact JSON body with HMAC-SHA256 and sets `RT-AccessCode`,
`RT-RequestID`, `RT-Timestamp` and `RT-Signature`. Requests now always include
`RT-AuthType: KEY_PAIR`. Custom headers cannot override RT headers, Host,
Content-Length or Content-Type. Use a trusted HTTPS origin without credentials,
query or fragment. The API uses absolute paths. Create a new client to rotate keys.
The server's `RT-AuthType` header appears as `authType` when supplied.

| Option | Default | Behavior |
| --- | --- | --- |
| baseUrl | https://api.esimaccess.com | Trusted API origin receiving signed requests |
| timeoutMs | 30000 | Time allowed for the HTTP request and response body |
| queueTimeoutMs | 30000 | Admission budget including guard time, up to 256 pending requests per queue |
| signal | unset | Client-wide AbortSignal for queued requests and guards. In-flight requests retain their HTTP timeout |
| rateLimitPerSecond | 8 | Values above 8 are capped. Clients sharing the same SDK module, origin and access code share one queue |
| checkReady | unset | Awaited after rate limiting and before signing |
| beforeRequest | unset | Synchronous guard immediately before dispatch |

Throwing from either guard prevents dispatch and propagates the original error.
Coordinate limits across processes in the application. The SDK never retries a
request or follows a redirect.

The interval after each dispatch uses that client's rate. Configure the same
lower rate on every instance if splitting capacity across processes. An expired
guard cannot cause a later send, but its own work may continue.

SDK errors expose `dispatched` (fetch was attempted), `retryAfterMs` (nullable),
and `backoffRecommended` (HTTP 429 or provider 900001). Caller guard errors and
abort reasons pass through unchanged. Queue expiry (`queue_timeout`) and overflow
(`queue_full`) occur before dispatch. Backoff is a scheduling hint for reads.
After an ambiguous write failure, including an order success missing `orderNo`,
reconcile with provider records before taking further action. Do not automatically
replay orders, top-ups, cancellations, status changes, SMS or webhook updates.

### Errors and upgrading from 0.1

Catch `EsimAccessError`. Record `status`, `code` and `requestId` for diagnosis.
Raw error bodies are omitted. The non-enumerable `error.response?.errorMsg`
contains the supplier's private explanation from either spelling of the field.

| Signal | Meaning and action |
| --- | --- |
| invalid_parameter | Input failed local validation. Correct it before sending. |
| response.success === false | The supplier explicitly rejected the request. Check the business code. |
| invalid_response | Invalid JSON, missing success flag or malformed list. Keep the previous catalog and investigate. |
| ETIMEDOUT or network error | The supplier may have received the write. Reconcile before retrying. |

A successful empty list returns `data: []`. Missing lists now throw.
TypeScript consumers should read `obj.packageList`, `obj.esimList`,
`obj.esimUsageList` or `obj.locationList` on raw list responses. Normalized
methods keep the original `obj` alongside `data` and `count`.

## Development

Run `npm ci`, `npm test` and `npm run lint`. Tests use simulated supplier
responses and include strict TypeScript checks. No live credentials are required.

[MIT license](LICENSE)
