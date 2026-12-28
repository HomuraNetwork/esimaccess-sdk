import { EsimAccess, EsimAccessStatic } from "..";

declare const client: EsimAccess;

async function check() {
  const packages = await client.getAllDataPackages({ dataType: 2 });
  packages.obj.packageList.map(pkg => pkg.discountRuleCode);
  (await client.queryProfiles({ startTime: "2026-01-01T00:00:00Z" })).obj.esimList.map(profile => profile.esimTranNo);
  (await client.queryUsage(["profile"])).obj.esimUsageList.map(usage => usage.dataUsage);
  (await client.getSupportedRegions()).obj.locationList.map(region => region.code);
  (await client.listUsage(["profile"])).data.map(usage => usage.remainingData);
  await client.orderProfiles([{ slug: "pass", count: 1, periodNum: 2 }], { transactionId: "txn" });
  const confirmation = await EsimAccessStatic.topUp({ esimTranNo: "profile", transactionId: "tx", packageCode: "pass", periodNum: "2" });
  confirmation.obj.iccid.toUpperCase();
  confirmation.obj.topUpEsimTranNo?.toUpperCase();
  await EsimAccessStatic.queryWebhook();
  (await EsimAccessStatic.getDayPassDiscountRules()).obj.list.map(rule => rule.periodRuleList[0].payRatio);
  // @ts-expect-error A top-up requires its own transaction ID.
  await client.topUp({ iccid: "card", packageCode: "pass" });
  // @ts-expect-error An order number cannot identify a profile for revocation.
  await EsimAccessStatic.revokeProfile({ orderNo: "order" });
}

async function checkBulk() {
  const { results } = await client.getUsageBulk(["a", "b"] as const, { concurrency: 2 });
  for (const item of results) {
    if (item.ok) item.data.totalData.toFixed();
    else item.error.retryAfterMs?.toFixed();
  }
  await EsimAccessStatic.getUsageBulk([]);
}
