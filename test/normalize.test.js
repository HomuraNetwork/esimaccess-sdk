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
