/*
 * Truecaller Gold cho Shadowrocket / Surge / Loon / Quantumult X
 *
 * Endpoint:
 *   GET https://premium-<region>.truecaller.com/v3/subscriptions/status
 *   GET https://premium-<region>.truecaller.com/v3/products/apple
 *
 * App tin tưởng response "trạng thái gói" từ máy chủ premium để vẽ UI và mở
 * tính năng phía client. Script trả về trạng thái Gold còn hạn tới 2099:
 *   - subscriptionStatus = SUBSCRIBED, isExpired = false, scope = paid_gold
 *   - product = renewable.gold.annual / GoldYearly / Apple
 *   - tier.id = gold kèm danh sách feature "Included"
 *   - /products/apple: danh sách tier Gold + feature
 *
 * URL khác -> pass-through nguyên vẹn ($done({})).
 * Lưu ý: chỉ mở khóa phần app kiểm tra từ status này; tính năng nào máy chủ
 * Truecaller tự kiểm tra quyền (entitlement) vẫn có thể bị giới hạn.
 */
(function () {
  "use strict";

  var url = ($request && $request.url) || "";
  var body = $response && $response.body;

  var features = [
    { id: "live_lookup", rank: 1, status: "Included", isFree: false },
    { id: "auto_spam_block", rank: 2, status: "Included", isFree: false },
    { id: "series_blocking", rank: 3, status: "Included", isFree: false },
    { id: "no_ads", rank: 4, status: "Included", isFree: false },
    { id: "extended_spam_blocking", rank: 5, status: "Included", isFree: false },
    { id: "advanced_caller_id", rank: 6, status: "Included", isFree: false },
    { id: "verified_badge", rank: 7, status: "Included", isFree: false },
    { id: "spam_stats", rank: 8, status: "Included", isFree: false },
    { id: "call_alert", rank: 9, status: "Included", isFree: false },
    { id: "premium_feature", rank: 12, status: "Included", isFree: false },
    { id: "identifai", rank: 15, status: "Included", isFree: false },
    { id: "siri_search", rank: 16, status: "Included", isFree: false },
    { id: "who_viewed_my_profile", rank: 17, status: "Included", isFree: false },
    { id: "who_searched_for_me", rank: 18, status: "Included", isFree: false },
    { id: "contact_request", rank: 19, status: "Included", isFree: false },
    { id: "incognito_mode", rank: 20, status: "Included", isFree: false },
    { id: "premium_badge", rank: 21, status: "Included", isFree: false },
    { id: "premium_app_icon", rank: 22, status: "Included", isFree: false },
    { id: "ghost_call", rank: 23, status: "Included", isFree: false },
    { id: "live_chat_support", rank: 24, status: "Included", isFree: false },
    { id: "call_recording", rank: 25, status: "Excluded", isFree: false },
    { id: "premium_support", rank: 25, status: "Included", isFree: false },
    { id: "family_sharing", rank: 26, status: "Excluded", isFree: false },
    { id: "gold_caller_id", rank: 27, status: "Included", isFree: false },
    { id: "announce_call", rank: 28, status: "Excluded", isFree: false },
    { id: "caller_id", rank: 29, status: "Included", isFree: true },
    { id: "spam_blocking", rank: 30, status: "Included", isFree: true },
    { id: "whatsapp_caller_id", rank: 31, status: "Excluded", isFree: false }
  ];

  function isStatus(u) {
    return /\/subscriptions\/status(?:[?#]|$)/.test(u);
  }

  function isProducts(u) {
    return /\/products\/apple(?:[?#]|$)/.test(u);
  }

  if (isStatus(url)) {
    // Giữ field gốc nếu response là JSON hợp lệ; không phụ thuộc body gốc.
    var obj = {};
    if (typeof body === "string" && body) {
      try {
        var parsed = JSON.parse(body);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          obj = parsed;
        }
      } catch (e) {}
    }

    obj.expire = "2099-12-31T23:59:59Z";
    obj.start = "2025-01-01T00:00:00Z";
    obj.paymentProvider = "Apple";
    obj.isExpired = false;
    obj.isGracePeriodExpired = false;
    obj.subscriptionStatus = "SUBSCRIBED";
    obj.inAppPurchaseAllowed = true;
    obj.product = {
      id: "renewable.gold.annual",
      sku: "renewable.gold.annual",
      contentType: "subscription",
      productType: "GoldYearly",
      isFreeTrial: false
    };
    obj.tier = { id: "gold", feature: features };
    obj.scope = "paid_gold";

    $done({ body: JSON.stringify(obj) });
    return;
  }

  if (isProducts(url)) {
    var out = {
      tier: [
        {
          id: "gold",
          product: [
            {
              productType: "GoldYearly",
              id: "renewable.gold.annual",
              sku: "renewable.gold.annual",
              contentType: "subscription",
              rank: 6,
              paymentProvider: "Apple",
              clientProductMetadata: {
                selectionRank: 5,
                displayOrder: 5,
                isEntitledPremiumScreenProduct: false
              }
            }
          ],
          feature: features,
          rank: 5
        }
      ]
    };

    $done({ body: JSON.stringify(out) });
    return;
  }

  $done({});
})();
