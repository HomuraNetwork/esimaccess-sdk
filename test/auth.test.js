const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");

const Config = require("../src/core/Config");
const { Auth } = require("../src/core/Auth");
const HttpClient = require("../src/core/HttpClient");
const RateLimiter = require("../src/core/RateLimiter");
const EsimAccessError = require("../src/errors/EsimAccessError");

function createConfig(overrides = {}) {
  return new Config({
    accessCode: "access-code",
    secretKey: "secret-key",
    rateLimitPerSecond: 1000,
    ...overrides,
  });
}

test("Config requires accessCode", () => {
  assert.throws(
    () => new Config({ secretKey: "secret" }),
    /`accessCode` is required/,
  );
});

test("Config requires secretKey", () => {
  assert.throws(
    () => new Config({ accessCode: "access" }),
    /`secretKey` is required/,
  );
});

test("Auth creates HMAC signature using official formula", () => {
  const originalNow = Date.now;
  const originalRandomUUID = crypto.randomUUID;

  Date.now = () => 1628670421;
  crypto.randomUUID = () => "4ce9d9cdac9e4e17b3a2c66c358c1ce2";

  try {
    const auth = new Auth(
      createConfig({
        accessCode: "11111",
        secretKey: "1111",
      }),
    );

    const context = auth.createRequestContext({ imsi: "326543826" });
    const expectedSignData =
      '16286704214ce9d9cdac9e4e17b3a2c66c358c1ce211111{"imsi":"326543826"}';
    const expectedSignature = crypto
      .createHmac("sha256", "1111")
      .update(expectedSignData)
      .digest("hex")
      .toLowerCase();

    assert.equal(context.requestBody, '{"imsi":"326543826"}');
    assert.equal(context.timestamp, "1628670421");
    assert.equal(context.requestId, "4ce9d9cdac9e4e17b3a2c66c358c1ce2");
    assert.equal(context.signature, expectedSignature);
    assert.deepEqual(context.headers, {
      "RT-AccessCode": "11111",
      "RT-RequestID": "4ce9d9cdac9e4e17b3a2c66c358c1ce2",
      "RT-Timestamp": "1628670421",
      "RT-Signature": expectedSignature,
    });
  } finally {
    Date.now = originalNow;
    crypto.randomUUID = originalRandomUUID;
  }
});

test("Auth uses empty string for empty request bodies", () => {
  const auth = new Auth(createConfig());
  const context = auth.createRequestContext("");

  assert.equal(context.requestBody, "");
});

test("HttpClient sends auth headers and parses JSON response", async () => {
  const originalFetch = global.fetch;
  const calls = [];

  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return {
      ok: true,
      status: 200,
      async text() {
        return JSON.stringify({ success: true, obj: { ok: true } });
      },
    };
  };

  try {
    const config = createConfig();
    const auth = new Auth(config);
    const httpClient = new HttpClient(
      config,
      auth,
      new RateLimiter(config.rateLimitPerSecond),
    );

    const response = await httpClient.post("/api/v1/open/balance/query", "");

    assert.deepEqual(response, { success: true, obj: { ok: true } });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://api.esimaccess.com/api/v1/open/balance/query");
    assert.equal(calls[0].options.body, "");
    assert.equal(calls[0].options.headers["RT-AccessCode"], "access-code");
    assert.ok(calls[0].options.headers["RT-RequestID"]);
    assert.ok(calls[0].options.headers["RT-Timestamp"]);
    assert.ok(calls[0].options.headers["RT-Signature"]);
  } finally {
    global.fetch = originalFetch;
  }
});

test("HttpClient wraps API failures in EsimAccessError", async () => {
  const originalFetch = global.fetch;

  global.fetch = async () => ({
    ok: true,
    status: 200,
    async text() {
      return JSON.stringify({
        success: false,
        errorCode: "200007",
        errorMsg: "Insufficient account balance",
      });
    },
  });

  try {
    const config = createConfig();
    const auth = new Auth(config);
    const httpClient = new HttpClient(
      config,
      auth,
      new RateLimiter(config.rateLimitPerSecond),
    );

    await assert.rejects(
      () => httpClient.post("/api/v1/open/balance/query", ""),
      (error) =>
        error instanceof EsimAccessError &&
        error.code === "200007" &&
        /Insufficient account balance/.test(error.message),
    );
  } finally {
    global.fetch = originalFetch;
  }
});
