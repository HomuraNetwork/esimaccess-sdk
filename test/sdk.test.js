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
  return Response.json({ success: true, obj: body });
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
    if (url.pathname.endsWith("/esim/topup")) {
      const { iccid, transactionId } = JSON.parse(options.body);
      return createSuccessResponse({ iccid, transactionId });
    }
    return createSuccessResponse({ orderNo: "example", packageList: [], esimList: [], esimUsageList: [], locationList: [] });
  };

  try {
    const client = await new EsimAccess(createConfig()).initialize();

    await client.getAllDataPackages({ locationCode: "US" });
    await client.orderProfiles({ transactionId: "txn-1", packageInfoList: [{ slug: "plan", count: 1, periodNum: 365 }] });
    await client.queryProfiles({ orderNo: "order-1" });
    await client.cancelProfile({ esimTranNo: "tran-1" });
    await client.suspendProfile({ iccid: "iccid-1" });
    await client.unsuspendProfile({ iccid: "iccid-1" });
    await client.revokeProfile({ iccid: "iccid-1" });
    await client.queryBalance();
    await client.topUp({ iccid: "iccid-1", packageCode: "TOPUP_1", transactionId: "txn-2" });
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
    if (url.pathname.endsWith("/esim/topup")) {
      const { iccid, transactionId } = JSON.parse(options.body);
      return createSuccessResponse({ iccid, transactionId });
    }
    return createSuccessResponse({ orderNo: "example", packageList: [], esimList: [], esimUsageList: [], locationList: [] });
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
        periodNum: "3",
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

test("semantic and normalized helpers provide ergonomic sdk access", async () => {
  const originalFetch = global.fetch;
  const calls = [];

  global.fetch = async (url, options) => {
    calls.push({ url: String(url), body: options.body });

    if (String(url).endsWith("/package/list")) {
      return createSuccessResponse({
        packageList: [
          {
            packageCode: "PKG1",
            name: "United States 1GB",
            price: 57000,
            retailPrice: 114000,
            volume: 1073741824,
            location: "US,CA",
            dataType: 1,
            supportTopUpType: 3,
          },
        ],
      });
    }

    if (String(url).endsWith("/esim/query")) {
      return createSuccessResponse({
        esimList: [
          {
            orderNo: "ORDER1",
            iccid: "ICCID1",
            esimTranNo: "TRAN1",
            esimStatus: "GOT_RESOURCE",
            smdpStatus: "RELEASED",
          },
        ],
      });
    }

    if (String(url).endsWith("/esim/usage/query")) {
      return createSuccessResponse({
        esimUsageList: [{ esimTranNo: "TRAN1", dataUsage: 10, totalData: 100 }],
      });
    }

    if (String(url).endsWith("/location/list")) {
      return createSuccessResponse({
        locationList: [{ code: "US", name: "United States", type: 1 }],
      });
    }

    if (String(url).endsWith("/balance/query")) {
      return createSuccessResponse({ balance: 100000 });
    }

    return createSuccessResponse({});
  };

  try {
    const client = await new EsimAccess(createConfig()).initialize();

    const countryPackages = await client.getCountryPackages("US");
    const topupsByIccid = await client.getTopupPackagesByIccid("ICCID1");
    const topupsByPackageCode = await client.getTopupPackagesByPackageCode("PKG1");
    const topupsBySlug = await client.getTopupPackagesBySlug("slug-1");
    const packageList = await client.listPackages("US");
    const order = await client.getOrder("ORDER1");
    const profiles = await client.listProfiles("ORDER1");
    const balanceValue = await client.getBalanceValue();
    const usage = await client.listUsage(["TRAN1"]);
    const regions = await client.listSupportedRegions();

    assert.equal(countryPackages.obj.packageList[0].packageCode, "PKG1");
    assert.equal(topupsByIccid.obj.packageList[0].packageCode, "PKG1");
    assert.equal(topupsByPackageCode.obj.packageList[0].packageCode, "PKG1");
    assert.equal(topupsBySlug.obj.packageList[0].packageCode, "PKG1");
    assert.equal(packageList.count, 1);
    assert.equal(packageList.data[0].packageCode, "PKG1");
    assert.equal(packageList.data[0].priceAmount, 5.7);
    assert.equal(packageList.data[0].retailPriceAmount, 11.4);
    assert.equal(packageList.data[0].volumeReadable, "1.00 GB");
    assert.equal(packageList.data[0].supportsTopUp, true);
    assert.equal(packageList.data[0].requiresTopUpPeriod, true);
    assert.deepEqual(packageList.data[0].locationCodes, ["US", "CA"]);
    assert.equal(order.obj.esimList[0].orderNo, "ORDER1");
    assert.equal(profiles.count, 1);
    assert.equal(profiles.data[0].esimTranNo, "TRAN1");
    assert.equal(profiles.data[0].canBeCancelled, true);
    assert.equal(balanceValue, 100000);
    assert.equal(usage.count, 1);
    assert.equal(usage.data[0].dataUsage, 10);
    assert.equal(usage.data[0].remainingData, 90);
    assert.equal(usage.data[0].usageRatio, 0.1);
    assert.equal(regions.count, 1);
    assert.equal(regions.data[0].code, "US");
    assert.equal(regions.data[0].isSingleCountry, true);

    assert.equal(
      calls[1].body,
      JSON.stringify({
        locationCode: "",
        type: "TOPUP",
        packageCode: "",
        slug: "",
        iccid: "ICCID1",
      }),
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("Day Pass discovery and extension follow the API request types", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push([url.pathname, JSON.parse(options.body)]);
    if (url.pathname.endsWith("/esim/topup")) {
      return createSuccessResponse({ iccid: "card", transactionId: "tx" });
    }
    return createSuccessResponse({
      packageList: [{ packageCode: "TOPUP_PASS", dataType: 2, supportTopUpType: 1 }],
    });
  });
  const client = await new EsimAccess(createConfig()).initialize();
  const filters = { type: "TOPUP", iccid: "card" };
  const result = await client.listPackages(filters);
  assert.equal(result.data[0].isTopupPackage, true);
  assert.equal(result.data[0].supportsTopUp, false);
  assert.equal(result.obj.packageList[0].type, undefined);
  const request = { esimTranNo: "profile", transactionId: "tx", packageCode: "TOPUP_PASS", periodNum: 2 };
  await client.topUp(request);
  assert.deepEqual(calls, [
    ["/api/v1/open/package/list", filters],
    ["/api/v1/open/esim/topup", { ...request, periodNum: "2" }],
  ]);
  assert.equal(request.periodNum, 2);
});

test("null top-up lists mean no offers, without masking catalog or API failures", async (t) => {
  let body;
  t.mock.method(globalThis, "fetch", async () => Response.json(body));
  const client = await new EsimAccess(createConfig()).initialize();
  for (const obj of [null, { packageList: null }]) {
    body = { success: true, obj };
    assert.deepEqual((await client.getTopupPackagesByIccid("ICCID1")).obj.packageList, []);
    assert.deepEqual((await client.listPackages({ type: "TOPUP" })).data, []);
    await assert.rejects(client.listPackages({ type: "BASE" }), { code: "invalid_response" });
  }
  body = { success: true, obj: {} };
  await assert.rejects(client.getTopupPackagesByIccid("ICCID1"), { code: "invalid_response" });
  body = { success: false, obj: null, errorCode: "failed" };
  await assert.rejects(client.getTopupPackagesByIccid("ICCID1"), { code: "failed" });
});

test("empty lists are valid, malformed supplier responses are not", async (t) => {
  let body;
  t.mock.method(globalThis, "fetch", async () => new Response(body));
  const client = await new EsimAccess(createConfig()).initialize();
  for (body of ["", "null", "{}", '{"success":true,"obj":{}}', '{"success":true,"obj":{"packageList":{}}}']) {
    await assert.rejects(client.listPackages(), { code: "invalid_response", status: 200 });
  }
  for (const request of [client.queryProfiles(), client.queryUsage(["profile"]), client.getSupportedRegions()]) {
    await assert.rejects(request, { code: "invalid_response" });
  }
  body = '{"success":"true","obj":{"packageList":[]}}';
  assert.deepEqual((await client.listPackages()).data, []);
});

test("errors preserve diagnostics without serializing response bodies", async (t) => {
  const client = await new EsimAccess(createConfig()).initialize();
  let response;
  t.mock.method(globalThis, "fetch", async () => response);
  for (response of [
    new Response("<html>private</html>", { status: 502 }),
    Response.json({ success: "false", errorCode: "101012", errorMessage: "private", obj: { token: "private" } }, { status: 403 }),
  ]) {
    await assert.rejects(client.queryBalance(), (error) => {
      assert.equal(error.status, response.status);
      assert.ok(error.requestId);
      assert.doesNotMatch(JSON.stringify(error) + error.stack, /private/);
      if (response.status === 403) {
        assert.equal(error.code, "101012");
        assert.equal(error.response.errorMsg, "private");
        assert.equal(error.response.success, false);
      } else assert.equal(error.code, "invalid_response");
      return true;
    });
  }
});

test("timeouts never resend a write or follow redirects", async (t) => {
  const client = await new EsimAccess(createConfig()).initialize();
  const send = t.mock.method(globalThis, "fetch", async (_, options) => {
    assert.equal(options.redirect, "error");
    throw new DOMException("timeout", "TimeoutError");
  });
  await assert.rejects(client.revokeProfile("card"), { code: "ETIMEDOUT" });
  assert.equal(send.mock.callCount(), 1);
});

test("clients share admission per account and a failed check prevents dispatch", async (t) => {
  const events = [];
  const stopped = new Error("stopped");
  let resume;
  const check = new Promise((resolve) => { resume = resolve; });
  const first = await new EsimAccess({ ...createConfig(), checkReady: () => check }).initialize();
  const second = await new EsimAccess({
    ...createConfig(),
    checkReady: async () => { events.push("check"); throw stopped; },
    beforeRequest: () => events.push("dispatch"),
  }).initialize();
  t.mock.method(globalThis, "fetch", async () => {
    events.push("sent");
    return Response.json({ success: true }, { headers: { "RT-AuthType": "KEY_PAIR" } });
  });
  const pending = first.queryBalance();
  const blocked = assert.rejects(second.queryBalance(), (error) => error === stopped);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(events, []);
  resume();
  assert.equal((await pending).authType, "KEY_PAIR");
  await blocked;
  assert.deepEqual(events, ["sent", "check"]);
});

test("invalid requests never enter dispatch", async (t) => {
  const send = t.mock.method(globalThis, "fetch", async () => createSuccessResponse({}));
  const client = await new EsimAccess(createConfig()).initialize();
  const item = { slug: "plan", count: 1 };
  const topup = { iccid: "card", packageCode: "plan", transactionId: "txn" };
  for (const request of [
    () => client.orderProfiles([item]),
    () => client.orderProfiles([], { transactionId: "t" }),
    () => client.orderProfiles([item], { transactionId: "t".repeat(51) }),
    () => client.orderProfiles([{ count: 1 }], { transactionId: "t" }),
    () => client.orderProfiles([{ ...item, periodNum: "2" }], { transactionId: "t" }),
    () => client.orderProfiles([item, { ...item, count: 30 }], { transactionId: "t" }),
    () => client.queryProfiles("", "", 0, 50),
    () => client.queryProfiles({ pager: { pageNum: 1, pageSize: 501 } }),
    () => client.cancelProfile({}),
    () => client.suspendProfile(" "),
    () => client.unsuspendProfile(),
    () => client.revokeProfile({ orderNo: "order" }),
    () => client.topUp("card", "plan"),
    () => client.topUp({ ...topup, periodNum: "366" }),
    () => client.topUp({ ...topup, periodNum: 0 }),
    () => client.topUp({ ...topup, periodNum: "1.5" }),
    () => client.queryUsage([]),
    () => client.queryUsage(Array(11).fill("profile")),
    () => client.queryUsage([" "]),
    () => client.sendSms("profile", "a".repeat(501)),
    () => client.setWebhook("invalid"),
    () => client.getTopupPackagesBySlug(""),
    () => client.getTopupPackagesByIccid(" "),
    () => client.listPackages({ dataType: 3 }),
  ]) await assert.rejects(request(), { code: "invalid_parameter" });
  assert.equal(send.mock.callCount(), 0);
});

test("instance and static clients query webhook settings and Day Pass pricing rules", async (t) => {
  const calls = [];
  const rule = { discountRuleCode: "pass", rewardType: 20, periodRuleList: [{ minDays: 1, maxDays: 4, payRatio: 0.96, discountAmount: null }] };
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push([options.method, url.pathname, JSON.parse(options.body)]);
    return createSuccessResponse({ list: [rule] });
  });
  const client = await EsimAccessStatic.init(createConfig());
  t.after(() => { EsimAccessStatic.client = undefined; });
  await client.queryWebhook();
  assert.deepEqual((await client.getDayPassDiscountRules()).obj.list, [rule]);
  await EsimAccessStatic.queryWebhook();
  await EsimAccessStatic.getDayPassDiscountRules({ discountRuleCode: "pass" });
  assert.deepEqual(calls, [
    ["POST", "/api/v1/open/webhook/query", {}],
    ["POST", "/api/v1/open/discountRule/list", {}],
    ["POST", "/api/v1/open/webhook/query", {}],
    ["POST", "/api/v1/open/discountRule/list", { discountRuleCode: "pass" }],
  ]);
});

test("getProfile requires one matching profile and respects both identifiers", async (t) => {
  const client = await EsimAccessStatic.init(createConfig());
  t.after(() => { EsimAccessStatic.client = undefined; });
  const profile = { iccid: "card", esimTranNo: "txn" };
  let esimList = [profile];
  t.mock.method(globalThis, "fetch", async () => createSuccessResponse({ esimList }));
  assert.equal((await EsimAccessStatic.getProfile({ iccid: "card" })).esimTranNo, "txn");
  assert.equal(await client.getProfile({ iccid: "other" }), null);
  assert.equal(await client.getProfile({ ...profile, esimTranNo: "other" }), null);
  esimList = [profile, { ...profile, esimTranNo: "another" }];
  assert.equal(await client.getProfile({ iccid: "card" }), null);
  await assert.rejects(client.getProfile({}), { code: "invalid_parameter" });
});
