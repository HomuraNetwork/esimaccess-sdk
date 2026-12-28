const test = require("node:test");
const assert = require("node:assert/strict");
const { setTimeout: delay } = require("node:timers/promises");
const { EsimAccess, EsimAccessStatic, EsimAccessError } = require("..");

const ids = n => Array.from({ length: n }, (_, i) => "profile-" + i);
const row = esimTranNo => ({ esimTranNo, dataUsage: 0, totalData: 10, lastUpdateTime: "2026-01-01T00:00:00+0000" });
const ok = esimUsageList => Response.json({ success: true, obj: { esimUsageList } });
const config = accessCode => ({ accessCode, secretKey: "mock", baseUrl: "https://bulk.invalid" });
const client = (name, options) => new EsimAccess({ ...config(name), ...options }).initialize();

function mock(t, handler) {
  const batches = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url.href, "https://bulk.invalid/api/v1/open/esim/usage/query");
    const batch = JSON.parse(options.body).esimTranNoList;
    batches.push(batch);
    return handler(batch, batches.length);
  });
  return batches;
}

test("public bulk API deduplicates in order and signs 10 + 1 without relaxing queryUsage", async t => {
  const batches = mock(t, batch => ok([...batch].reverse().map(row)));
  const api = await EsimAccessStatic.init(config("ordered"));
  t.after(() => { EsimAccessStatic.client = undefined; });
  await assert.rejects(api.queryUsage(ids(11)), { code: "invalid_parameter" });
  await assert.rejects(api.getUsageBulk(["valid", " "]), { code: "invalid_parameter" });
  await assert.rejects(api.getUsageBulk(ids(1), { concurrency: 9 }), { code: "invalid_parameter" });
  assert.deepEqual(await api.getUsageBulk([]), { results: [] });
  const { results } = await EsimAccessStatic.getUsageBulk([...ids(11), ...ids(2)]);
  assert.deepEqual(batches, [ids(10), ["profile-10"]]);
  assert.deepEqual(results, ids(11).map(id => ({ id, ok: true, data: row(id) })));
});

test("only exact unique or identical records match, never by ICCID or position", async t => {
  mock(t, () => ok([
    { ...row("foreign"), iccid: "missing" }, row("good"), row("good"),
    { ...row("blank-date"), lastUpdateTime: "" },
    row("conflict"), { ...row("conflict"), totalData: 9 }, row("conflict"),
    { ...row("bad"), dataUsage: -1 }, { ...row("empty"), totalData: null },
    { ...row("date"), lastUpdateTime: "invalid" }, null, row("CASE"),
  ]));
  const api = await client("mixed");
  const { results } = await api.getUsageBulk(["missing", "good", "blank-date", "conflict", "bad", "empty", "date", "case"]);
  for (const item of results) {
    if (item.id === "good") assert.deepEqual(item.data, row("good"));
    else if (item.id === "blank-date") assert.deepEqual(item.data, { ...row("blank-date"), lastUpdateTime: "" });
    else {
      assert.equal(item.ok, false);
      assert.ok(item.error instanceof EsimAccessError);
      assert.equal(item.error.code, "invalid_response");
      assert.equal(item.error.dispatched, true);
    }
  }
  assert.doesNotMatch(JSON.stringify(results), /foreign/);
});

test("failed middle batch preserves siblings and later reads without replay", async t => {
  const batches = mock(t, (batch, n) => n === 2 ? new Response("offline", { status: 502 }) : ok(batch.map(row)));
  const { results } = await (await client("partial")).getUsageBulk(ids(21));
  assert.equal(batches.length, 3);
  assert.deepEqual(results.map(x => x.ok), ids(21).map((_, i) => i < 10 || i === 20));
  assert.equal(results[10].error.status, 502);
});

for (const status of [429, 200]) {
  test("backoff stops queued batches and preserves earlier successes: " + status, async t => {
    const batches = mock(t, (batch, n) => n === 1 ? ok(batch.map(row)) :
      status === 429 ? new Response("", { status, headers: { "Retry-After": "60" } }) :
        Response.json({ success: false, errorCode: "900001" }));
    const { results } = await (await client("limited" + status)).getUsageBulk(ids(41), { concurrency: 3 });
    assert.equal(batches.length, 2);
    assert.equal(results[0].ok, true);
    assert.equal(results[10].error.dispatched, true);
    assert.equal(results[10].error.backoffRecommended, true);
    assert.equal(results[20].error.dispatched, false);
    assert.equal(results[40].error.retryAfterMs, status === 429 ? 60000 : 1000);
  });
}

test("maintenance and queued cancellation propagate unchanged and release the account", async t => {
  const batches = mock(t, batch => ok(batch.map(row)));
  const reason = new Error("maintenance");
  const api = await client("guards", { checkReady() { throw reason; } });
  await assert.rejects(api.getUsageBulk(ids(21), { concurrency: 2 }), error => error === reason);
  const controller = new AbortController();
  const slow = await client("guards", { checkReady: () => new Promise(() => {}) });
  const pending = slow.getUsageBulk(ids(21), { signal: controller.signal, concurrency: 2 });
  controller.abort(reason);
  await assert.rejects(pending, error => error === reason);
  await (await client("guards")).queryUsage(ids(1));
  assert.equal(batches.length, 1);
});

test("concurrent clients share actual dispatch spacing and overlap slow responses", async t => {
  const times = [];
  let release;
  const secondStarted = new Promise(resolve => { release = resolve; });
  mock(t, async batch => {
    times.push(performance.now());
    if (times.length === 1) await secondStarted;
    else release();
    return ok(batch.map(row));
  });
  const a = await client("shared-bulk", { rateLimitPerSecond: 5, checkReady: () => delay(30) });
  const b = await client("shared-bulk", { rateLimitPerSecond: 5 });
  const [bulk] = await Promise.all([a.getUsageBulk(ids(11), { concurrency: 2 }), b.queryUsage(["another"])]);
  assert.equal(bulk.results.length, 11);
  assert.equal(times.length, 3);
  assert.ok(times[1] - times[0] >= 200 && times[2] - times[1] >= 200);
  assert.ok(bulk.results.every(item => item.ok));
});
