# esimaccess-sdk

Node.js SDK for the eSIM Access reseller API.

## Installation

```bash
npm install esimaccess-sdk
```

## Initialization

```javascript
const { EsimAccess } = require("esimaccess-sdk");

const client = new EsimAccess({
  accessCode: "<YOUR_ACCESS_CODE>",
  secretKey: "<YOUR_SECRET_KEY>"
});
```

## Development

```bash
npm test
```
