> [!WARNING]
> This SDK was written by Codex and has not been independently tested.

# esimaccess-sdk

Unofficial Node.js SDK for the [eSIM Access reseller API](https://docs.esimaccess.com/).

This project is not affiliated with or endorsed by eSIM Access. It was built to provide a more ergonomic Node.js developer experience on top of the public reseller API.

This SDK was inspired by the package shape and usability of `airalo-nodejs-sdk`, but it is an independent implementation for eSIM Access and follows the eSIM Access API and authentication model.

## What It Adds

Compared with hand-written signed `fetch` or `curl` calls, the SDK gives you:

- automatic `RT-AccessCode`, `RT-RequestID`, `RT-Timestamp`, `RT-Signature`
- a built-in `8 req/s` rate limiter by default
- instance mode and static mode APIs
- convenience overloads for common operations
- consistent `EsimAccessError` errors
- lightweight webhook parsing helpers
- normalized list helpers and semantic convenience methods

Package normalization keeps the supplier fields intact and adds convenience
fields alongside them. In particular, `activeType` is preserved while
`activationPolicy` exposes its known meaning, and `descriptionList` is preserved
while `descriptionEntries` and `descriptionText` provide safe structured and
plain-text forms. Conflicting supplier data is not silently overwritten: for
example, `smsStatus`/`smsMode` remain authoritative API values while
`hasDeviceSmsAllowance` separately reports an explicit SMS or MMS allowance in
the package description.

## Design Goals

This SDK tries to balance two different use cases:

- staying close to the official eSIM Access API so vendor docs still map cleanly
- feeling like a real Node.js SDK instead of a signed `curl` wrapper

That is why most methods expose both:

- raw payload support for full wire-level control
- convenience overloads and normalized helpers for day-to-day application code

## Requirements

- Node.js `>=18`

## Installation

```bash
npm install esimaccess-sdk
```

## Authentication

eSIM Access requests use `AccessCode` and `SecretKey` together.

For every request the SDK creates these headers automatically:

- `RT-AccessCode`
- `RT-RequestID`
- `RT-Timestamp`
- `RT-Signature`

Signature formula:

```text
signData = timestamp + requestId + accessCode + requestBody
signature = HMACSHA256(signData, secretKey).toLowerCase()
```

## Initialization

### Instance usage

```javascript
const { EsimAccess } = require("esimaccess-sdk");

async function main() {
  const client = new EsimAccess({
    accessCode: "<YOUR_ACCESS_CODE>",
    secretKey: "<YOUR_SECRET_KEY>",
  });

  await client.initialize();

  const balance = await client.queryBalance();
  console.log(balance);
}

main().catch(console.error);
```

### Static usage

```javascript
const { EsimAccessStatic } = require("esimaccess-sdk");

async function main() {
  await EsimAccessStatic.init({
    accessCode: "<YOUR_ACCESS_CODE>",
    secretKey: "<YOUR_SECRET_KEY>",
  });

  const balance = await EsimAccessStatic.queryBalance();
  console.log(balance);
}

main().catch(console.error);
```

## Configuration

```javascript
const client = new EsimAccess({
  accessCode: "<YOUR_ACCESS_CODE>",
  secretKey: "<YOUR_SECRET_KEY>",
  baseUrl: "https://api.esimaccess.com",
  timeoutMs: 30000,
  rateLimitPerSecond: 8,
  defaultHeaders: {
    "X-Custom-Header": "value",
  },
});
```

The limiter is shared by clients with the same API origin and access code in
one Node process. Multiple processes must coordinate their own request volume.
Requests are sent once, with redirects disabled. After waiting for admission,
the SDK awaits an optional `checkReady()` callback, signs the payload and calls
the synchronous `beforeRequest()` guard immediately before sending. Throwing
from either guard prevents dispatch and propagates the original error.

To request signature authentication explicitly, set `"RT-AuthType": "KEY_PAIR"`
in `defaultHeaders`. When supplied by the server, the response header is exposed
as `authType` on results and errors.

## Ergonomic Method Forms

Most methods support two styles:

- convenience arguments for common use
- raw object payloads for full API control

### Get packages

Convenience form:

```javascript
const packages = await client.getAllDataPackages("US");
const topups = await client.getAllDataPackages("US", "TOPUP", "PKG1");
```

Raw payload form:

```javascript
const packages = await client.getAllDataPackages({
  locationCode: "US",
  type: "TOPUP",
  packageCode: "PKG1",
  slug: "",
  iccid: "",
});
```

### Order profiles

Convenience form:

```javascript
const response = await client.orderProfiles(
  [
    {
      packageCode: "7aa948d363",
      count: 1,
      price: 15000,
    },
  ],
  {
    transactionId: "your_txn_id",
    amount: 15000,
  },
);
```

Raw payload form:

```javascript
const response = await client.orderProfiles({
  transactionId: "your_txn_id",
  amount: 15000,
  packageInfoList: [
    {
      packageCode: "7aa948d363",
      count: 1,
      price: 15000,
    },
  ],
});
```

### Query profiles

Convenience form:

```javascript
const response = await client.queryProfiles("B25080914060004", "", 1, 50);
```

Semantic shortcut:

```javascript
const response = await client.getOrder("B25080914060004");
```

Raw payload form:

```javascript
const response = await client.queryProfiles({
  orderNo: "B25080914060004",
  iccid: "",
  pager: {
    pageNum: 1,
    pageSize: 50,
  },
});
```

### Profile actions

```javascript
await client.cancelProfile("ICCID_VALUE", "ESIM_TRAN_NO");
await client.suspendProfile("ICCID_VALUE", "ESIM_TRAN_NO");
await client.unsuspendProfile("ICCID_VALUE", "ESIM_TRAN_NO");
await client.revokeProfile("ICCID_VALUE", "ESIM_TRAN_NO");
```

You can also pass raw payload objects.

### Balance and regions

```javascript
const balance = await client.queryBalance();
const regions = await client.getSupportedRegions();
```

Normalized shortcuts:

```javascript
const balanceValue = await client.getBalanceValue();
const normalizedRegions = await client.listSupportedRegions();
```

### Top up

Convenience form:

```javascript
const response = await client.topUp(
  "89852000263213655345",
  "TOPUP_JC172",
  "1747191693771_topup_partner7",
);
```

Raw payload form:

```javascript
const response = await client.topUp({
  iccid: "89852000263213655345",
  packageCode: "TOPUP_JC172",
  transactionId: "1747191693771_topup_partner7",
});
```

For Day Pass extensions, query `listPackages({ type: "TOPUP", iccid })` and use the compatible package for the same plan variant. Supply `periodNum` (1–365 days) to `topUp`. The SDK sends it as a string. Initial orders use an integer in `packageInfoList`.

### Day Pass discount rules

```javascript
const rules = await client.getDayPassDiscountRules();
const selected = await client.getDayPassDiscountRules({ discountRuleCode: "UNLIMITED_PLAN_DISC" });
const tiers = selected.obj.list.map(rule => rule.periodRuleList);
```

Match the package's `discountRuleCode` to `obj.list`. Each rule has a
`validPeriod` and day ranges with a fixed deduction (reward type 10) or a
pay ratio (20). These are supplier terms. Retail pricing stays with your app.

### Query and set webhook

`await client.queryWebhook()` reads the current settings via POST
`/api/v1/open/webhook/query`. It returns the supplier response unchanged
apart from the standard SDK metadata. Both queries also work in static mode.

String shortcut:

```javascript
await client.setWebhook("https://webhook.endpoint.site/unique-webhook");
```

Object payload:

```javascript
await client.setWebhook({
  webhook: "https://webhook.endpoint.site/unique-webhook",
});
```

### Send SMS

Convenience form:

```javascript
await client.sendSms("23072017992029", "Your Message!");
```

Raw payload form:

```javascript
await client.sendSms({
  esimTranNo: "23072017992029",
  message: "Your Message!",
});
```

### Query usage

Convenience form:

```javascript
await client.queryUsage(["25030303480009"]);
```

Raw payload form:

```javascript
await client.queryUsage({
  esimTranNoList: ["25030303480009"],
});
```

## Semantic Shortcuts

These helpers keep the official API available, but expose more intent-driven names:

```javascript
await client.getCountryPackages("US");
await client.getTopupPackagesByIccid("89852000263213655345");
await client.getTopupPackagesByPackageCode("TOPUP_JC172");
await client.getTopupPackagesBySlug("US_1_7");
await client.getOrder("B25080914060004");
```

## Normalized Helpers

If you want a more SDK-like shape instead of digging through `response.obj`, use the normalized helpers:

```javascript
const packages = await client.listPackages("US");
console.log(packages.data);
console.log(packages.count);

const profiles = await client.listProfiles("B25080914060004");
const usage = await client.listUsage(["25030303480009"]);
const regions = await client.listSupportedRegions();
```

Those helpers preserve the original response fields and also add:

- `data`: normalized array form
- `count`: item count
- derived fields like `priceAmount`, `volumeReadable`, `supportsTopUp`, `usageRatio`, `canBeCancelled`

Example:

```javascript
const packages = await client.listPackages("US");

console.log(packages.data[0].price); // 57000
console.log(packages.data[0].priceAmount); // 5.7
console.log(packages.data[0].volume); // 1073741824
console.log(packages.data[0].volumeReadable); // "1.00 GB"
```

If you prefer the raw official payload shape, keep using `getAllDataPackages()`, `queryProfiles()`, `queryUsage()`, and `getSupportedRegions()`.

## Webhook Helpers

Webhook handling is still your application’s responsibility, but the SDK exposes small helpers so you do not have to re-define event names and basic payload parsing.

```javascript
const {
  WEBHOOK_TYPES,
  isWebhookEventType,
  parseWebhookEvent,
} = require("esimaccess-sdk");

const event = parseWebhookEvent(req.body);

if (event.notifyType === WEBHOOK_TYPES.DATA_USAGE) {
  console.log(event.iccid, event.remainThreshold);
}

if (!isWebhookEventType(event.notifyType)) {
  console.log("Unknown webhook type", event.raw);
}
```

The SDK intentionally does not auto-route webhook business logic. In most systems that part is better handled by the application because storage, retries, notifications, and state transitions are domain-specific.

## Notes On Comments And Stability

- Comments in the source focus on protocol quirks and non-obvious SDK decisions, not line-by-line narration.
- Semantic helpers are additive convenience APIs; the raw methods remain the most stable match to vendor documentation.
- Normalized fields are derived from the current public API and are meant to improve ergonomics, but your application should still retain raw identifiers like `orderNo`, `iccid`, and `esimTranNo`.

## Request limits

Orders require a transaction ID (up to 50 characters) and 1–30 profiles.
Each item needs a slug or package code and a positive integer count. Profile
queries default to page 1 with 50 results (pages 1–10000, sizes 5–500).
Profile actions, top-ups and SMS require an ICCID or eSIM transaction number.
SMS messages allow 500 characters. Usage queries accept 1–10 transaction numbers.

## Error Handling

A timeout has code `ETIMEDOUT`. Reconcile uncertain writes before retrying.
For explicit rejections, `error.response.success` is false. Both supplier
message spellings are available through the non-enumerable
`error.response?.errorMsg`. Treat this value as private. Errors omit raw
bodies. Valid empty lists still produce an empty array.

The SDK throws `EsimAccessError` for:

- config validation failures
- invalid request parameters (`invalid_parameter`, before dispatch)
- invalid JSON, missing success or missing list fields (`invalid_response`)
- timeout errors
- network errors
- non-2xx HTTP responses
- API responses with `success: false`

```javascript
const { EsimAccess, EsimAccessError } = require("esimaccess-sdk");

try {
  const client = new EsimAccess({
    accessCode: "<YOUR_ACCESS_CODE>",
    secretKey: "<YOUR_SECRET_KEY>",
  });

  await client.initialize();
  await client.queryBalance();
} catch (error) {
  if (error instanceof EsimAccessError) {
    console.error(error.message);
    console.error(error.code);
    console.error(error.status);
    console.error(error.requestId);
  } else {
    console.error(error);
  }
}
```

## Notes

- eSIM Access currently does not provide a sandbox environment.
- Test calls run against the live API.
- The vendor recommends using real account funds and canceling test orders when appropriate.
- Official rate limit is `8` requests per second, and the SDK applies that limit by default.
- Time values are UTC, country codes are Alpha-2 ISO, and data values are in bytes.

## Development

```bash
npm run lint
npm test
```

Normalized packages expose `billingModel` (fixed or daily) and `dataPolicy` (total, daily_speed_reduced, daily_cutoff or daily_unlimited). Unknown data types produce null for both fields. Use `supportsTopUp` and `requiresTopUpPeriod` independently of the data policy.
