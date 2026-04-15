const test = require("node:test");
const assert = require("node:assert/strict");

const {
  WEBHOOK_TYPES,
  isWebhookEventType,
  parseWebhookEvent,
} = require("../src");

test("isWebhookEventType recognizes known types", () => {
  assert.equal(isWebhookEventType(WEBHOOK_TYPES.DATA_USAGE), true);
  assert.equal(isWebhookEventType("UNKNOWN_TYPE"), false);
});

test("parseWebhookEvent normalizes webhook payloads", () => {
  const parsed = parseWebhookEvent({
    notifyType: "DATA_USAGE",
    eventGenerateTime: "2025-07-21T10:57:28Z",
    notifyId: "abc123",
    content: {
      orderNo: "B25052822150009",
      transactionId: "unique_id_from_partner",
      esimTranNo: "25052822150009",
      iccid: "8943108170001029631",
      totalVolume: 53687091200,
      orderUsage: 48335585458,
      remain: 5351505742,
      remainThreshold: 0.1,
    },
  });

  assert.equal(parsed.notifyType, "DATA_USAGE");
  assert.equal(parsed.isKnownType, true);
  assert.equal(parsed.orderNo, "B25052822150009");
  assert.equal(parsed.iccid, "8943108170001029631");
  assert.equal(parsed.esimTranNo, "25052822150009");
  assert.equal(parsed.transactionId, "unique_id_from_partner");
  assert.equal(parsed.remainThreshold, 0.1);
});

test("parseWebhookEvent rejects non-object payloads", () => {
  assert.throws(() => parseWebhookEvent(null), /must be an object/);
});
