const crypto = require("crypto");

function toRequestBody(body) {
  if (body === undefined || body === null || body === "") {
    return "";
  }

  if (typeof body === "string") {
    return body;
  }

  return JSON.stringify(body);
}

class Auth {
  constructor(config) {
    this.config = config;
  }

  createRequestContext(body) {
    const timestamp = String(Date.now());
    const requestId = crypto.randomUUID();
    const requestBody = toRequestBody(body);
    // eSIM Access signs the exact serialized request body string.
    const signData =
      timestamp + requestId + this.config.accessCode + requestBody;
    const signature = crypto
      .createHmac("sha256", this.config.secretKey)
      .update(signData)
      .digest("hex")
      .toLowerCase();

    return {
      timestamp,
      requestId,
      requestBody,
      signature,
      headers: {
        "RT-AccessCode": this.config.accessCode,
        "RT-RequestID": requestId,
        "RT-Timestamp": timestamp,
        "RT-Signature": signature,
      },
    };
  }
}

module.exports = {
  Auth,
  toRequestBody,
};
