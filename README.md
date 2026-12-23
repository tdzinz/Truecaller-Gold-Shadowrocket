# Truecaller Gold cho Shadowrocket

Mở khóa **Truecaller Gold** trên iOS bằng Shadowrocket: giả response trạng thái gói từ `premium-*.truecaller.com` thành Gold còn hạn tới 2099, đủ feature `Included` (ẩn quảng cáo, caller ID, chặn spam mở rộng, incognito, ghi âm cuộc gọi...).

## Link dùng ngay

| Thứ | Link raw |
|---|---|
| **Module (chính)** | `https://raw.githubusercontent.com/tdzinz/Truecaller-Gold-Shadowrocket/refs/heads/main/TruecallerGold.module` |
| **Config riêng** (không cần module) | `https://raw.githubusercontent.com/tdzinz/Truecaller-Gold-Shadowrocket/refs/heads/main/TruecallerGold.conf` |

## Cách dùng module

1. Shadowrocket → **Module** → dấu **+** → dán link raw của `TruecallerGold.module` → tải về → bật module.
2. Chắc chắn **config đang dùng** đã bật **HTTPS Decryption** và CA của config đó đã cài + tin cậy trong iOS.
3. Bật VPN → **tắt hẳn Truecaller** rồi mở lại → vào **Settings → Premium**: phải hiện **Truecaller Gold**.

## Cách dùng config riêng

1. Shadowrocket → **Cấu hình (Config)** → dấu **+** → dán link raw của `TruecallerGold.conf` → tải về → **Dùng cấu hình**.
2. Bấm `ⓘ` của config vừa dùng → **HTTPS Decryption** → bật → **Certificate** → **Generate new CA certificate** → **Install certificate**.
3. iOS **Cài đặt → Cài đặt chung → VPN & Quản lý thiết bị** → cài profile → **Cài đặt chung → Thông tin → Cài đặt tin cậy chứng chỉ** → bật tin cậy cho Shadowrocket CA.
4. Bật VPN → tắt hẳn Truecaller → mở lại.

Lưu ý:
- `TruecallerGold.conf` sẽ **thay config đang dùng**. `[Rule]` là `FINAL,PROXY`; đổi thành `FINAL,DIRECT` nếu không muốn toàn bộ traffic qua proxy.
- File không chứa CA sẵn; phải tự tạo/cài/tin cậy CA như bước 2–3.
- Chặn QUIC (UDP 443) cho `truecaller.com` để app không đi HTTP/3 vòng qua MITM.

## Script làm gì

- `GET https://premium-<region>.truecaller.com/v3/subscriptions/status`
  - Trả `subscriptionStatus = SUBSCRIBED`, `isExpired = false`, `isGracePeriodExpired = false`, `expire = 2099-12-31T23:59:59Z`, `paymentProvider = Apple`, `inAppPurchaseAllowed = true`, `scope = paid_gold`.
  - `product = { id: "renewable.gold.annual", sku: "renewable.gold.annual", contentType: "subscription", productType: "GoldYearly" }`.
  - `tier = { id: "gold", feature: [...] }` — danh sách feature theo bản mới nhất của `aleotoidayy/nghluan` (2026-01).
  - Giữ các field lạ khác trong response gốc nếu là JSON; body rỗng/hỏng vẫn trả Gold.
- `GET https://premium-<region>.truecaller.com/v3/products/apple`
  - Trả danh sách tier Gold + product + feature để màn hình mua gói cũng hiện Gold.
- URL khác: pass-through nguyên vẹn.

## Giới hạn (nói thật)

Script chỉ mở khóa những gì app quyết định dựa trên response status này (UI Gold, ẩn quảng cáo, ghi âm cuộc gọi phía client, các tính năng client đọc `tier.feature`). Tính năng nào máy chủ Truecaller tự kiểm tra quyền tài khoản (ví dụ caller ID server-side cho số lạ, who viewed profile, spam stats...) vẫn có thể không hoạt động hoặc trả dữ liệu giới hạn. Không có gì đảm bảo 100% trên mọi phiên bản app; nếu Truecaller đổi endpoint/schema thì cần cập nhật script.

Nguồn tham khảo: `aleotoidayy/nghluan` (script Gold đầy đủ, 2026-01), `liorix1`, `sbunkov`, `DrStrangeVN`, `zozocao` (cùng pattern `premium-*.truecaller.com/v3/(subscriptions/status|products/apple)`).

## Cấu trúc

```
TruecallerGold.module  # module Shadowrocket (script remote) - bản chính
TruecallerGold.conf    # config riêng, có [MITM] enable = true
scripts/truecaller.js  # script chính
build.js               # sinh module + conf từ script
test.js                # test logic + kiểm tra module/conf
```
