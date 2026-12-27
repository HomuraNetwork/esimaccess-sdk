const EsimAccessError = require("../errors/EsimAccessError");

function requireParameter(condition, message) {
  if (!condition) throw new EsimAccessError(message, { code: "invalid_parameter" });
}

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function requireProfile(payload) {
  requireParameter(hasText(payload?.iccid) || hasText(payload?.esimTranNo), "Provide iccid or esimTranNo.");
}

module.exports = { requireParameter, hasText, requireProfile };
