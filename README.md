# esimaccess-sdk

Node.js SDK for the [eSIM Access reseller API](https://docs.esimaccess.com/).

The SDK follows the public eSIM Access API closely and automatically handles:

- `RT-AccessCode`
- `RT-RequestID`
- `RT-Timestamp`
- `RT-Signature`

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

## API Methods

### Get all data packages

```javascript
const response = await client.getAllDataPackages({
  locationCode: "US",
});
```

Top-up package lookup:

```javascript
const response = await client.getAllDataPackages({
  type: "TOPUP",
  iccid: "89852000263213655345",
});
```

### Order profiles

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

### Cancel profile

```javascript
const response = await client.cancelProfile({
  esimTranNo: "23120118156818",
});
```

### Suspend profile

```javascript
const response = await client.suspendProfile({
  iccid: "89852245280001138065",
});
```

### Unsuspend profile

```javascript
const response = await client.unsuspendProfile({
  iccid: "89852245280001138065",
});
```

### Revoke profile

```javascript
const response = await client.revokeProfile({
  iccid: "89852245280001138065",
});
```

### Query balance

```javascript
const response = await client.queryBalance();
```

### Top up

```javascript
const response = await client.topUp({
  iccid: "89852000263213655345",
  packageCode: "TOPUP_JC172",
  transactionId: "1747191693771_topup_partner7",
});
```

### Set webhook

String shortcut:

```javascript
const response = await client.setWebhook(
  "https://webhook.endpoint.site/unique-webhook",
);
```

Object payload:

```javascript
const response = await client.setWebhook({
  webhook: "https://webhook.endpoint.site/unique-webhook",
});
```

### Send SMS

```javascript
const response = await client.sendSms({
  esimTranNo: "23072017992029",
  message: "Your Message!",
});
```

### Query usage

```javascript
const response = await client.queryUsage({
  esimTranNoList: ["25030303480009"],
});
```

### Get supported regions

```javascript
const response = await client.getSupportedRegions();
```

## Error handling

The SDK throws `EsimAccessError` for:

- config validation failures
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
    console.error(error.response);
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
npm test
```
