const test = require("node:test");
const assert = require("node:assert/strict");

const { EsimAccess, EsimAccessStatic, EsimAccessError } = require("../src");

function createConfig() {
  return {
    accessCode: "access-code",
    secretKey: "secret-key",
    rateLimitPerSecond: 1000,
  };
}

function createSuccessResponse(body) {
  return {
    ok: true,
    status: 200,
    async text() {
      return JSON.stringify({
        success: true,
        obj: body,
      });
    },
  };
}

test("EsimAccess requires initialize before use", async () => {
  const client = new EsimAccess(createConfig());

  await assert.rejects(
    () => client.queryBalance(),
    (error) =>
      error instanceof EsimAccessError &&
      /must be initialized before use/.test(error.message),
  );
});

test("EsimAccessStatic requires init before use", async () => {
  EsimAccessStatic.client = undefined;

  await assert.rejects(
    () => EsimAccessStatic.queryBalance(),
    (error) =>
      error instanceof EsimAccessError &&
      /must be initialized with init/.test(error.message),
  );
});

test("SDK methods call the documented endpoints", async () => {
  const originalFetch = global.fetch;
  const calls = [];

  global.fetch = async (url, options) => {
    calls.push({ url: String(url), body: options.body });
    return createSuccessResponse({ path: String(url) });
  };

  try {
    const client = await new EsimAccess(createConfig()).initialize();

    await client.getAllDataPackages({ locationCode: "US" });
    await client.orderProfiles({ transactionId: "txn-1" });
    await client.queryProfiles({ orderNo: "order-1" });
    await client.cancelProfile({ esimTranNo: "tran-1" });
    await client.suspendProfile({ iccid: "iccid-1" });
    await client.unsuspendProfile({ iccid: "iccid-1" });
    await client.revokeProfile({ iccid: "iccid-1" });
    await client.queryBalance();
    await client.topUp({ iccid: "iccid-1", packageCode: "TOPUP_1" });
    await client.setWebhook("https://example.com/webhook");
    await client.sendSms({ esimTranNo: "tran-1", message: "hello" });
    await client.queryUsage({ esimTranNoList: ["tran-1"] });
    await client.getSupportedRegions();

    assert.deepEqual(
      calls.map((call) => call.url),
      [
        "https://api.esimaccess.com/api/v1/open/package/list",
        "https://api.esimaccess.com/api/v1/open/esim/order",
        "https://api.esimaccess.com/api/v1/open/esim/query",
        "https://api.esimaccess.com/api/v1/open/esim/cancel",
        "https://api.esimaccess.com/api/v1/open/esim/suspend",
        "https://api.esimaccess.com/api/v1/open/esim/unsuspend",
        "https://api.esimaccess.com/api/v1/open/esim/revoke",
        "https://api.esimaccess.com/api/v1/open/balance/query",
        "https://api.esimaccess.com/api/v1/open/esim/topup",
        "https://api.esimaccess.com/api/v1/open/webhook/save",
        "https://api.esimaccess.com/api/v1/open/esim/sendSms",
        "https://api.esimaccess.com/api/v1/open/esim/usage/query",
        "https://api.esimaccess.com/api/v1/open/location/list",
      ],
    );

    assert.equal(calls[7].body, JSON.stringify({}));
    assert.equal(calls[12].body, JSON.stringify({}));
    assert.equal(
      calls[9].body,
      JSON.stringify({ webhook: "https://example.com/webhook" }),
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("EsimAccessStatic proxies to the instance client", async () => {
  const originalFetch = global.fetch;

  global.fetch = async () => createSuccessResponse({ balance: 100000 });

  try {
    await EsimAccessStatic.init(createConfig());
    const response = await EsimAccessStatic.queryBalance();

    assert.deepEqual(response, {
      success: true,
      obj: { balance: 100000 },
    });
  } finally {
    global.fetch = originalFetch;
    EsimAccessStatic.client = undefined;
  }
});

test("convenience method overloads build official payloads", async () => {
  const originalFetch = global.fetch;
  const calls = [];

  global.fetch = async (url, options) => {
    calls.push({ url: String(url), body: options.body });
    return createSuccessResponse({ ok: true });
  };

  try {
    const client = await new EsimAccess(createConfig()).initialize();

    await client.getAllDataPackages("US", "TOPUP", "PKG1", "slug-1", "iccid-1", 2);
    await client.orderProfiles(
      [{ packageCode: "PKG1", count: 1, price: 15000 }],
      { transactionId: "txn-1", amount: 15000 },
    );
    await client.queryProfiles("ORDER1", "ICCID1", 2, 20);
    await client.cancelProfile("ICCID1", "TRAN1");
    await client.topUp("ICCID1", "TOPUP1", "TXN2", "TRAN2", 3);
    await client.sendSms("TRAN1", "hello", "ICCID1");
    await client.queryUsage(["TRAN1", "TRAN2"]);

    assert.equal(
      calls[0].body,
      JSON.stringify({
        locationCode: "US",
        type: "TOPUP",
        packageCode: "PKG1",
        slug: "slug-1",
        iccid: "iccid-1",
        dataType: 2,
      }),
    );
    assert.equal(
      calls[1].body,
      JSON.stringify({
        transactionId: "txn-1",
        amount: 15000,
        packageInfoList: [{ packageCode: "PKG1", count: 1, price: 15000 }],
      }),
    );
    assert.equal(
      calls[2].body,
      JSON.stringify({
        orderNo: "ORDER1",
        iccid: "ICCID1",
        pager: {
          pageNum: 2,
          pageSize: 20,
        },
      }),
    );
    assert.equal(
      calls[3].body,
      JSON.stringify({
        iccid: "ICCID1",
        esimTranNo: "TRAN1",
      }),
    );
    assert.equal(
      calls[4].body,
      JSON.stringify({
        iccid: "ICCID1",
        packageCode: "TOPUP1",
        transactionId: "TXN2",
        esimTranNo: "TRAN2",
        periodNum: 3,
      }),
    );
    assert.equal(
      calls[5].body,
      JSON.stringify({
        esimTranNo: "TRAN1",
        message: "hello",
        iccid: "ICCID1",
      }),
    );
    assert.equal(
      calls[6].body,
      JSON.stringify({
        esimTranNoList: ["TRAN1", "TRAN2"],
      }),
    );
  } finally {
    global.fetch = originalFetch;
  }
});
