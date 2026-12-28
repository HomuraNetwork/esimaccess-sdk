const test = require("node:test");
const assert = require("node:assert/strict");
const { createHmac } = require("node:crypto");
const { setTimeout: delay } = require("node:timers/promises");
const { EsimAccess } = require("..");

function client(accessCode, options = {}) {
  return new EsimAccess({
    accessCode, secretKey: "test-only", baseUrl: "https://gateway.invalid", ...options,
  }).initialize();
}

test("signs the validated snapshot at dispatch and reserves transport headers", async t => {
  const item = { slug: "plan", count: 1 };
  const api = await client("snapshot", {
    defaultHeaders: { "rt-accesscode": "bad", "RT-AUTHTYPE": "bad", Host: "elsewhere", "content-type": "bad" },
    checkReady() { item.count = 80; },
  });
  let sent;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    sent = { url, ...options };
    return Response.json({ success: true, obj: { orderNo: "order" } });
  });
  await api.orderProfiles([item], { transactionId: "tx" });
  assert.equal(sent.url.origin, "https://gateway.invalid");
  const h = new Headers(sent.headers);
  assert.equal(h.get("rt-accesscode"), "snapshot");
  assert.equal(h.get("rt-authtype"), "KEY_PAIR");
  assert.equal(h.get("content-type"), "application/json");
  assert.equal(h.has("host"), false);
  assert.equal(JSON.parse(sent.body).packageInfoList[0].count, 1);
  const signed = h.get("rt-timestamp") + h.get("rt-requestid") + "snapshot" + sent.body;
  assert.equal(h.get("rt-signature"), createHmac("sha256", "test-only").update(signed).digest("hex"));
  assert.equal(JSON.stringify(api).includes("test-only"), false);
  await assert.rejects(api.httpClient.post("//elsewhere.invalid"), { dispatched: false });
  assert.throws(() => client("unsafe", { baseUrl: "http://example.com" }));
});

test("delayed guards cannot bunch dispatches or hold the queue through HTTP", async t => {
  const calls = [];
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  t.mock.method(globalThis, "fetch", async () => {
    calls.push(performance.now());
    if (calls.length === 1) await pending;
    return Response.json({ success: true, obj: { balance: 0 } });
  });
  const a = await client("shared", { checkReady: () => delay(160), rateLimitPerSecond: 1000 });
  const b = await client("shared", { rateLimitPerSecond: 1000, queueTimeoutMs: 2000 });
  const first = a.queryBalance();
  try {
    await b.queryBalance();
    assert.ok(calls[1] - calls[0] >= 125);
  } finally { finish(); }
  await first;
});

test("aborting a queued waiter preserves FIFO and a stuck guard expires without dispatch", async t => {
  const send = t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
  const controller = new AbortController();
  const a = await client("queue", { queueTimeoutMs: 60, checkReady: () => new Promise(() => {}) });
  const b = await client("queue", { signal: controller.signal });
  const c = await client("queue");
  const first = assert.rejects(a.queryBalance(), { code: "queue_timeout", dispatched: false });
  const reason = new Error("maintenance");
  const blocked = assert.rejects(b.queryBalance(), error => error === reason);
  const last = c.queryBalance();
  controller.abort(reason);
  await blocked;
  assert.equal(send.mock.callCount(), 0);
  await Promise.all([first, last]);
  assert.equal(send.mock.callCount(), 1);
});

test("write failures expose dispatch and backoff without replay", async t => {
  const replies = [
    new Response("busy", { status: 429, headers: { "Retry-After": "3" } }),
    Response.json({ success: false, errorCode: 900001 }),
    Response.json({ success: true, obj: {} }),
  ];
  const send = t.mock.method(globalThis, "fetch", async () => replies.shift());
  const api = await client("writes");
  const order = () => api.orderProfiles([{ slug: "plan", count: 1 }], { transactionId: "tx" });
  await assert.rejects(api.sendSms("profile", "test"), { dispatched: true, backoffRecommended: true, retryAfterMs: 3000 });
  await assert.rejects(api.cancelProfile("card"), { dispatched: true, backoffRecommended: true, code: 900001 });
  await assert.rejects(order(), { dispatched: true, code: "invalid_response" });
  await assert.rejects(api.orderProfiles([{ slug: "plan", count: 1, price: NaN }], { transactionId: "tx" }), { dispatched: false });
  await assert.rejects(api.getAllDataPackages({ type: "bad" }), { dispatched: false });
  assert.equal(send.mock.callCount(), 3);
});
