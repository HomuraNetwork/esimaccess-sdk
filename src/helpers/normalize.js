function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function formatMoney(value) {
  if (typeof value !== "number") {
    return null;
  }

  // eSIM Access money fields are integer values scaled by 10,000.
  return value / 10000;
}

function formatBytes(bytes) {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0) {
    return null;
  }

  if (bytes === 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** index;
  const decimals = value >= 100 || index === 0 ? 0 : value >= 10 ? 1 : 2;

  return `${value.toFixed(decimals)} ${units[index]}`;
}

function isRegionalCode(code) {
  return typeof code === "string" && code.startsWith("!");
}

function cleanString(value) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

const ACTIVATION_POLICY_BY_TYPE = Object.freeze({
  1: "first-installation",
  2: "first-network-connection",
  3: "after-purchase",
});

const SMS_MODE_BY_STATUS = Object.freeze({
  0: "unsupported",
  1: "api-and-device",
  2: "api-only",
});

function normalizeDescriptionEntry(entry) {
  if (typeof entry === "string") {
    const content = cleanString(entry);
    return content ? { title: null, content } : null;
  }

  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    return null;
  }

  const title = cleanString(entry.title);
  const content = cleanString(
    entry.content ?? entry.text ?? entry.description ?? entry.value,
  );
  if (!title && !content) return null;

  return {
    ...entry,
    title,
    content,
  };
}

function normalizeDescriptionEntries(description, descriptionList) {
  return [description, ...asArray(descriptionList)]
    .map(normalizeDescriptionEntry)
    .filter(Boolean);
}

function hasDeviceSmsAllowance(descriptionEntries) {
  return descriptionEntries.some(({ title, content }) => {
    const text = `${title || ""} ${content || ""}`;
    return /\b(?:sms|mms|text messages?)\b/i.test(text) &&
      /\b(?:unlimited|included?|allowance|messages?|texts?)\b/i.test(text);
  });
}

function normalizeLocationCodes(location) {
  return typeof location === "string"
    ? location
        .split(",")
        .map((code) => code.trim())
        .filter(Boolean)
    : [];
}

function normalizeCountryCode(code) {
  const normalized = String(code || "").trim().toLowerCase();
  return /^[a-z]{2}$/.test(normalized) ? normalized : null;
}

function summarizeNetworks(locationNetworkList) {
  const operators = [];
  for (const location of asArray(locationNetworkList)) {
    for (const operator of asArray(location?.operatorList)) {
      const name = cleanString(operator?.operatorName);
      const networkType = cleanString(operator?.networkType);
      if (!name) continue;
      operators.push(networkType ? `${name} ${networkType}` : name);
    }
  }
  return Array.from(new Set(operators));
}

function inferPackageKind(item, requestType) {
  const explicitType = String(item.type || item.packageType || requestType || "").toLowerCase();
  return explicitType === "topup" || explicitType === "top-up" ? "topup" : "plan";
}

const DATA_POLICIES = {
  1: "total",
  2: "daily_speed_reduced",
  3: "daily_cutoff",
  4: "daily_unlimited",
};

function normalizePackage(item = {}, requestType) {
  const dataPolicy = DATA_POLICIES[Number(item.dataType)] ?? null;
  const topUpType = Number(item.supportTopUpType);
  const locationCodes = normalizeLocationCodes(item.location);
  const countryCodes = Array.from(
    new Set(locationCodes.map(normalizeCountryCode).filter(Boolean)),
  );
  const networkNames = summarizeNetworks(item.locationNetworkList);
  const packageKind = inferPackageKind(item, requestType);
  const descriptionEntries = normalizeDescriptionEntries(
    item.description,
    item.descriptionList,
  );
  const activeType = item.activeType ?? null;
  const smsStatus = item.smsStatus ?? null;

  return {
    ...item,
    packageCode: item.packageCode ?? null,
    slug: item.slug ?? null,
    name: item.name ?? null,
    price: item.price ?? null,
    currencyCode: item.currencyCode ?? null,
    volume: item.volume ?? null,
    smsStatus,
    smsMode: SMS_MODE_BY_STATUS[Number(smsStatus)] ?? null,
    hasDeviceSmsAllowance: hasDeviceSmsAllowance(descriptionEntries),
    dataType: item.dataType ?? null,
    dataPolicy,
    billingModel: dataPolicy === null ? null : dataPolicy === "total" ? "fixed" : "daily",
    duration: item.duration ?? null,
    durationUnit: item.durationUnit ?? null,
    location: item.location ?? null,
    favorite: item.favorite ?? false,
    speed: item.speed ?? null,
    activeType,
    activationPolicy: ACTIVATION_POLICY_BY_TYPE[Number(activeType)] ?? null,
    unusedValidTime: item.unusedValidTime ?? null,
    description: item.description ?? null,
    descriptionList: asArray(item.descriptionList),
    descriptionEntries,
    descriptionText:
      descriptionEntries.map(({ content }) => content).filter(Boolean).join("\n") ||
      null,
    supportTopUpType: item.supportTopUpType ?? null,
    locationNetworkList: asArray(item.locationNetworkList),
    moneyScale: 10000,
    priceRaw: item.price ?? null,
    retailPriceRaw: item.retailPrice ?? null,
    priceAmount: formatMoney(item.price),
    retailPriceAmount: formatMoney(item.retailPrice),
    currency: item.currencyCode ?? null,
    volumeBytes: item.volume ?? null,
    volumeReadable: formatBytes(item.volume),
    supportsTopUp: topUpType === 2 || topUpType === 3,
    requiresTopUpPeriod: topUpType === 3,
    isUnlimited: dataPolicy === "daily_unlimited",
    packageKind,
    isTopupPackage: packageKind === "topup",
    fupPolicy: cleanString(item.fupPolicy),
    ipExport: cleanString(item.ipExport),
    networkNames,
    networkSummary: networkNames.join(", ") || null,
    // Regions and multi-country plans arrive as a comma-delimited string.
    locationCodes,
    countryCodes,
  };
}

function normalizePackageListResponse(response = {}, requestType) {
  const packageList = response.obj.packageList.map((item) => normalizePackage(item, requestType));

  return {
    ...response,
    data: packageList,
    count: packageList.length,
  };
}

function normalizeRegion(item = {}) {
  const code = item.code ?? null;

  return {
    ...item,
    code,
    name: item.name ?? null,
    type: item.type ?? null,
    subLocationList: asArray(item.subLocationList),
    isMultiCountry: item.type === 2,
    isSingleCountry: item.type === 1,
    isSpecialCode: isRegionalCode(code),
  };
}

function normalizeRegionListResponse(response = {}) {
  const regions = response.obj.locationList.map(normalizeRegion);

  return {
    ...response,
    data: regions,
    count: regions.length,
  };
}

function normalizeProfile(item = {}) {
  return {
    ...item,
    iccid: item.iccid ?? null,
    esimTranNo: item.esimTranNo ?? null,
    orderNo: item.orderNo ?? null,
    smdpStatus: item.smdpStatus ?? null,
    esimStatus: item.esimStatus ?? null,
    packageCode: item.packageCode ?? null,
    // This mirrors the vendor rule documented for refundable unused profiles.
    canBeCancelled:
      item.esimStatus === "GOT_RESOURCE" && item.smdpStatus === "RELEASED" &&
      (item.orderUsage == null || item.orderUsage === 0 || item.orderUsage === "0"),
    isActive: item.esimStatus === "IN_USE" || item.smdpStatus === "ENABLED",
  };
}

function normalizeProfileListResponse(response = {}) {
  const esimList = response.obj.esimList.map(normalizeProfile);

  return {
    ...response,
    data: esimList,
    count: esimList.length,
  };
}

function normalizeUsage(item = {}) {
  const totalData = item.totalData ?? null;
  const dataUsage = item.dataUsage ?? null;
  // API usage updates are delayed upstream, so derived values are helpers,
  // not a promise of real-time carrier accuracy.
  const remainData =
    typeof totalData === "number" && typeof dataUsage === "number"
      ? Math.max(totalData - dataUsage, 0)
      : null;

  return {
    ...item,
    esimTranNo: item.esimTranNo ?? null,
    totalData,
    dataUsage,
    lastUpdateTime: item.lastUpdateTime ?? null,
    remainingData: remainData,
    totalDataReadable: formatBytes(totalData),
    dataUsageReadable: formatBytes(dataUsage),
    remainingDataReadable: formatBytes(remainData),
    usageRatio:
      typeof totalData === "number" &&
      totalData > 0 &&
      typeof dataUsage === "number"
        ? dataUsage / totalData
        : null,
  };
}

function normalizeUsageResponse(response = {}) {
  const usageList = response.obj.esimUsageList.map(normalizeUsage);

  return {
    ...response,
    data: usageList,
    count: usageList.length,
  };
}

function normalizeBalanceResponse(response = {}) {
  const balance = response?.obj?.balance ?? null;

  return {
    ...response,
    balance,
    balanceAmount: formatMoney(balance),
  };
}

module.exports = {
  formatMoney,
  formatBytes,
  normalizePackage,
  normalizePackageListResponse,
  normalizeRegion,
  normalizeRegionListResponse,
  normalizeProfile,
  normalizeProfileListResponse,
  normalizeUsage,
  normalizeUsageResponse,
  normalizeBalanceResponse,
};
