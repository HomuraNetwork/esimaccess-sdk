function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizePackage(item = {}) {
  return {
    ...item,
    packageCode: item.packageCode ?? null,
    slug: item.slug ?? null,
    name: item.name ?? null,
    price: item.price ?? null,
    currencyCode: item.currencyCode ?? null,
    volume: item.volume ?? null,
    smsStatus: item.smsStatus ?? null,
    dataType: item.dataType ?? null,
    duration: item.duration ?? null,
    durationUnit: item.durationUnit ?? null,
    location: item.location ?? null,
    favorite: item.favorite ?? false,
    speed: item.speed ?? null,
    supportTopUpType: item.supportTopUpType ?? null,
    locationNetworkList: asArray(item.locationNetworkList),
  };
}

function normalizePackageListResponse(response = {}) {
  const packageList = asArray(response?.obj?.packageList).map(normalizePackage);

  return {
    ...response,
    data: packageList,
    count: packageList.length,
  };
}

function normalizeRegion(item = {}) {
  return {
    ...item,
    code: item.code ?? null,
    name: item.name ?? null,
    type: item.type ?? null,
    subLocationList: asArray(item.subLocationList),
  };
}

function normalizeRegionListResponse(response = {}) {
  const regions = asArray(response?.obj?.locationList).map(normalizeRegion);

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
  };
}

function normalizeProfileListResponse(response = {}) {
  const esimList = asArray(response?.obj?.esimList).map(normalizeProfile);

  return {
    ...response,
    data: esimList,
    count: esimList.length,
  };
}

function normalizeUsage(item = {}) {
  return {
    ...item,
    esimTranNo: item.esimTranNo ?? null,
    totalData: item.totalData ?? null,
    dataUsage: item.dataUsage ?? null,
    lastUpdateTime: item.lastUpdateTime ?? null,
  };
}

function normalizeUsageResponse(response = {}) {
  const usageList = asArray(response?.obj?.esimUsageList).map(normalizeUsage);

  return {
    ...response,
    data: usageList,
    count: usageList.length,
  };
}

function normalizeBalanceResponse(response = {}) {
  return {
    ...response,
    balance: response?.obj?.balance ?? null,
  };
}

module.exports = {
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
