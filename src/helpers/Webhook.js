const WEBHOOK_TYPES = Object.freeze({
  CHECK_HEALTH: "CHECK_HEALTH",
  ORDER_STATUS: "ORDER_STATUS",
  SMDP_EVENT: "SMDP_EVENT",
  ESIM_STATUS: "ESIM_STATUS",
  DATA_USAGE: "DATA_USAGE",
  VALIDITY_USAGE: "VALIDITY_USAGE",
});

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isWebhookEventType(value) {
  return Object.values(WEBHOOK_TYPES).includes(value);
}

function parseWebhookEvent(payload) {
  if (!isPlainObject(payload)) {
    throw new TypeError("Webhook payload must be an object.");
  }

  const notifyType = payload.notifyType;
  const content = isPlainObject(payload.content) ? payload.content : {};

  return {
    raw: payload,
    notifyType,
    isKnownType: isWebhookEventType(notifyType),
    eventGenerateTime: payload.eventGenerateTime ?? null,
    notifyId: payload.notifyId ?? null,
    content,
    orderNo: content.orderNo ?? null,
    iccid: content.iccid ?? null,
    esimTranNo: content.esimTranNo ?? null,
    transactionId: content.transactionId ?? null,
    esimStatus: content.esimStatus ?? null,
    smdpStatus: content.smdpStatus ?? null,
    remainThreshold: content.remainThreshold ?? null,
  };
}

module.exports = {
  WEBHOOK_TYPES,
  isWebhookEventType,
  parseWebhookEvent,
};
