#!/usr/bin/env node
// Test logic script Truecaller + kiểm tra module/conf sinh ra.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const dir = __dirname;
const src = fs.readFileSync(path.join(dir, "truecaller.js"), "utf8");

function run(url, body) {
  let result = null;
  const ctx = {
    $request: { url },
    $response: body === undefined ? {} : { body },
    $done: (v) => { result = v; },
    console
  };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return result === undefined || result === null ? result : JSON.parse(JSON.stringify(result));
}

const STATUS = "https://premium-noneu.truecaller.com/v3/subscriptions/status";
const PRODUCTS = "https://premium-noneu.truecaller.com/v3/products/apple";

let passed = 0;
function t(name, fn) {
  fn();
  passed++;
  console.log("ok - " + name);
}

t("status: ép Gold còn hạn 2099, tier gold, đủ feature", () => {
  const out = run(STATUS, JSON.stringify({ expire: "2020-01-01T00:00:00Z", isExpired: true, subscriptionStatus: "EXPIRED" }));
  const obj = JSON.parse(out.body);
  assert.strictEqual(obj.subscriptionStatus, "SUBSCRIBED");
  assert.strictEqual(obj.isExpired, false);
  assert.strictEqual(obj.isGracePeriodExpired, false);
  assert.strictEqual(obj.paymentProvider, "Apple");
  assert.strictEqual(obj.inAppPurchaseAllowed, true);
  assert.strictEqual(obj.scope, "paid_gold");
  assert.strictEqual(obj.expire, "2099-12-31T23:59:59Z");
  assert.strictEqual(obj.product.id, "renewable.gold.annual");
  assert.strictEqual(obj.product.sku, "renewable.gold.annual");
  assert.strictEqual(obj.product.productType, "GoldYearly");
  assert.strictEqual(obj.tier.id, "gold");
  assert.ok(Array.isArray(obj.tier.feature));
  const f = Object.fromEntries(obj.tier.feature.map((x) => [x.id, x]));
  for (const id of ["no_ads", "caller_id", "spam_blocking", "gold_caller_id", "incognito_mode", "advanced_caller_id", "siri_search"]) {
    assert.strictEqual(f[id].status, "Included", id);
  }
  assert.strictEqual(f.no_ads.isFree, false);
});

t("status: giữ field lạ trong response gốc", () => {
  const out = run(STATUS, JSON.stringify({ userId: 123, extra: { a: 1 } }));
  const obj = JSON.parse(out.body);
  assert.strictEqual(obj.userId, 123);
  assert.deepStrictEqual(obj.extra, { a: 1 });
  assert.strictEqual(obj.tier.id, "gold");
});

t("status: body rỗng / không phải JSON vẫn trả Gold", () => {
  for (const b of ["", undefined, "<html>error</html>", "[]", "null"]) {
    const out = run(STATUS, b);
    const obj = JSON.parse(out.body);
    assert.strictEqual(obj.subscriptionStatus, "SUBSCRIBED");
    assert.strictEqual(obj.tier.id, "gold");
  }
});

t("status: URL có query string vẫn nhận", () => {
  const out = run(STATUS + "?locale=vi", "{}");
  assert.strictEqual(JSON.parse(out.body).tier.id, "gold");
});

t("products/apple: trả tier gold + product + feature", () => {
  const out = run(PRODUCTS, "{}");
  const obj = JSON.parse(out.body);
  assert.strictEqual(obj.tier.length, 1);
  assert.strictEqual(obj.tier[0].id, "gold");
  assert.strictEqual(obj.tier[0].product[0].productType, "GoldYearly");
  assert.strictEqual(obj.tier[0].product[0].id, "renewable.gold.annual");
  assert.ok(obj.tier[0].feature.length >= 20);
});

t("URL khác: pass-through", () => {
  assert.deepStrictEqual(run("https://api4.truecaller.com/v1/search", "{}"), {});
  assert.deepStrictEqual(run("https://premium-noneu.truecaller.com/v3/subscriptions/cancel", "{}"), {});
  assert.deepStrictEqual(run("", "{}"), {});
});

t("module: pattern, script remote, MITM %APPEND%", () => {
  const m = fs.readFileSync(path.join(dir, "TruecallerGold.module"), "utf8");
  assert.ok(m.includes("pattern=^https?:\\/\\/premium-(.+)\\.truecaller\\.com\\/v\\d+\\/(subscriptions|products\\/apple)"));
  assert.ok(m.includes("script-path=https://raw.githubusercontent.com/tdzinz/Truecaller-Gold-Shadowrocket/refs/heads/main/scripts/truecaller.js?v=1"));
  assert.ok(m.includes("requires-body=true"));
  assert.ok(m.includes("hostname = %APPEND% premium*.truecaller.com"));
});

t("conf: [MITM] enable = true, hostname không %APPEND%, chặn QUIC", () => {
  const c = fs.readFileSync(path.join(dir, "TruecallerGold.conf"), "utf8");
  assert.ok(c.includes("[MITM]\nenable = true\nhostname = premium*.truecaller.com"));
  assert.ok(!c.includes("%APPEND%"));
  assert.ok(c.includes("AND,((DOMAIN-SUFFIX,truecaller.com),(PROTOCOL,UDP),(DEST-PORT,443)),REJECT"));
  assert.ok(c.includes("scripts/truecaller.js?v=1"));
});

console.log(`\n${passed} tests passed`);
