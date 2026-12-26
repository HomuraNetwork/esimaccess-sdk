const test = require("node:test");
const assert = require("node:assert/strict");

const { normalizePackage, normalizePackageListResponse } = require("../src/helpers/normalize");

test("normalizePackage preserves raw money fields and exposes decimal amounts", () => {
  const pkg = normalizePackage({
    packageCode: "JC063",
    name: "Japan 1GB 7Days",
    price: 7000,
    retailPrice: 10500,
    currencyCode: "USD",
    volume: 1073741824,
    location: "JP",
    supportTopUpType: 2,
    fupPolicy: "",
    ipExport: "HK",
    locationNetworkList: [
      {
        locationCode: "JP",
        operatorList: [
          { operatorName: "NTT docomo", networkType: "5G" },
          { operatorName: "KDDI/au", networkType: "5G" },
        ],
      },
    ],
  });

  assert.equal(pkg.price, 7000);
  assert.equal(pkg.priceRaw, 7000);
  assert.equal(pkg.priceAmount, 0.7);
  assert.equal(pkg.retailPriceRaw, 10500);
  assert.equal(pkg.retailPriceAmount, 1.05);
  assert.equal(pkg.moneyScale, 10000);
  assert.equal(pkg.currency, "USD");
  assert.equal(pkg.volumeBytes, 1073741824);
  assert.equal(pkg.volumeReadable, "1.00 GB");
  assert.deepEqual(pkg.locationCodes, ["JP"]);
  assert.deepEqual(pkg.countryCodes, ["jp"]);
  assert.equal(pkg.supportsTopUp, true);
  assert.equal(pkg.packageKind, "plan");
  assert.equal(pkg.isTopupPackage, false);
  assert.equal(pkg.fupPolicy, null);
  assert.equal(pkg.ipExport, "HK");
  assert.deepEqual(pkg.networkNames, ["NTT docomo 5G", "KDDI/au 5G"]);
});

test("normalizePackage distinguishes topup package kind from topup support", () => {
  const base = normalizePackage({
    packageCode: "BASE1",
    type: "BASE",
    supportTopUpType: 2,
  });
  const topup = normalizePackage({
    packageCode: "TOPUP1",
    type: "TOPUP",
    supportTopUpType: 0,
  });

  assert.equal(base.supportsTopUp, true);
  assert.equal(base.packageKind, "plan");
  assert.equal(base.isTopupPackage, false);

  assert.equal(topup.supportsTopUp, false);
  assert.equal(topup.packageKind, "topup");
  assert.equal(topup.isTopupPackage, true);
});

test("normalizePackage exposes activation and structured package descriptions without hiding raw conflicts", () => {
  const descriptions = [
    {
      title: "High-Speed Data",
      content: "75GB of high-speed data during the validity period.",
    },
    {
      title: "Local Calls",
      content: "Unlimited local calling within Canada during the validity period.",
    },
    {
      title: "SMS",
      content: "Unlimited SMS and MMS during the validity period.",
    },
    {
      title: "Check Usage",
      content: "Send a text message with the keyword CHECK to 1888.",
    },
  ];
  const pkg = normalizePackage({
    packageCode: "PMJ9AFZEP",
    activeType: 3,
    unusedValidTime: 1,
    smsStatus: 0,
    descriptionList: descriptions,
  });

  assert.equal(pkg.activeType, 3);
  assert.equal(pkg.activationPolicy, "after-purchase");
  assert.equal(pkg.unusedValidTime, 1);
  assert.equal(pkg.smsStatus, 0);
  assert.equal(pkg.smsMode, "unsupported");
  assert.equal(pkg.hasDeviceSmsAllowance, true);
  assert.equal(pkg.descriptionList, descriptions);
  assert.deepEqual(pkg.descriptionEntries[2], descriptions[2]);
  assert.match(pkg.descriptionText, /Unlimited SMS and MMS/);
  assert.doesNotMatch(pkg.descriptionText, /\[object Object\]/);
});

test("normalizePackage accepts legacy string descriptions and unknown enum values", () => {
  const pkg = normalizePackage({
    activeType: 99,
    smsStatus: 99,
    description: "Primary description",
    descriptionList: ["Additional description", null, {}],
  });

  assert.equal(pkg.activationPolicy, null);
  assert.equal(pkg.smsMode, null);
  assert.deepEqual(pkg.descriptionEntries, [
    { title: null, content: "Primary description" },
    { title: null, content: "Additional description" },
  ]);
});

test("normalizePackageListResponse exposes a normalized data array", () => {
  const response = normalizePackageListResponse({
    success: true,
    obj: {
      packageList: [
        { packageCode: "PKG1", price: 10000, retailPrice: 15000, location: "JP" },
        { packageCode: "PKG2", price: 20000, retailPrice: 30000, location: "JP,KR" },
      ],
    },
  });

  assert.equal(response.count, 2);
  assert.equal(response.data[0].priceAmount, 1);
  assert.deepEqual(response.data[1].countryCodes, ["jp", "kr"]);
});

test("Day Pass billing and extension support are independent", () => {
  for (const [dataType, dataPolicy, billingModel] of [
    [1, "total", "fixed"],
    [2, "daily_speed_reduced", "daily"],
    [3, "daily_cutoff", "daily"],
    [4, "daily_unlimited", "daily"],
    [5, null, null],
  ]) {
    const pkg = normalizePackage({ dataType, supportTopUpType: 1 });
    assert.equal(pkg.billingModel, billingModel);
    assert.equal(pkg.dataPolicy, dataPolicy);
    assert.equal(pkg.isUnlimited, dataType === 4);
    assert.equal(pkg.supportsTopUp, false);
  }
  const pass = normalizePackage({ dataType: "2", supportTopUpType: "3" });
  assert.equal(pass.billingModel, "daily");
  assert.equal(pass.supportsTopUp, true);
  assert.equal(pass.requiresTopUpPeriod, true);
});
