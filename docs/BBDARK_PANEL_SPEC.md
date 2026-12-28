# BangBang Dark — panel & economy spec (captured 2026-12-26)

Source: headless puppeteer session against https://bangbangdark.com/ (account provided by
owner, read-only: no spins, claims, purchases, upgrades, battle entries). Harness in
`E:\ToolLo\KiemTien\bbdark-shots\capture8.js` (boot chain: POST /api/login → reload →
click `a.play` → poll DOM for lobby marker). Screenshots `90_lobby.png`…`102_bag.png`,
DOM text dumps `capture8_text/*.txt`. Panels leak full structure into `document.body.innerText`
(canvas UI + DOM overlay text); economy numbers below are verbatim from those dumps.

## 1. Currencies & account state (lobby HUD)

- Xu (gold): 26.604 — Xu Khóa (bound gold): 32.437 — Xu Bạc (silver): 48.420.800
- Other currencies seen in bag: Topaz, Hồng Bảo, Thạch Anh Mặt Trời, Thủy Tinh Moonlight,
  Mảnh Sắt, Bạc, Vé VP, Phiếu đổi Skin Tank, Điểm Củi, Củi Lửa Trại.
- Account: "Long Tong", EXP 600/13000 (4%), THỂ LỰC 500/300 (166%), rank plate "LV.5 Điều Thuyền",
  VIP bonus line "EXP +10% Xu Bạc +10%".
- Lobby warning banner (verbatim): "CÁNH BÁO: LINK WEB NHẬN TANK, XU VÀ CODE TRONG KÊNH CHAT LÀ LƯA ĐÁO, VÀO LÀ MẤT TÀI KHOẢN".
- Chat tabs: Tổng / Room / Team / Guild / Chat ri…; channel filter "Thường";
  broadcast lines format: "[Loa]Hệ thống: Chúc mừng người chơi X mở <Tank> nhận Tank <Tank>!"
  and "[Loa]Hệ thống: Chúc mừng [<player>] tank [<Tank>] tăng thành công đến LvN!!!"

## 2. Panel inventory (lobby entry points → behavior)

| Entry (coords @1280×800) | Panel | DOM text leaked |
|---|---|---|
| bottom SHOP (472,771) | Shop w/ egg gacha, tabs Toàn bộ/SALE/Xu Khóa, pages 1·2·3 | yes (42 lines) |
| event row QUÀ MỚI NGAY (683,65) | monthly login-gift calendar | yes (54) |
| event row VÒNG QUAY MM (757,65) | lucky wheel (view-only) | yes (82) |
| event row Tiệc Liên Trai (610,65) | party/banquet milestone event | yes (49) |
| mid BXH (733,530) | leaderboard | yes (60) |
| mid GUILD (847,530) | guild (tabs Tổng/Room/Team/Guild/Chat ri) | yes (117) |
| card PHỤ BẢN (948,258) | PVE chapter map (full-screen) | title only; nodes canvas |
| card LEAGUE (742,410) | ranked match entry — no overlay panel | no (no-op capture) |
| left VIP (33,205) | VIP tiers/perks | yes (51) |
| right HUẤN LUYỆN (1245,355) | training — no overlay captured | no (no-op capture) |
| bottom TÍNH NĂNG (790,771) | crystal board system | yes (68) |
| bottom TÚI (1048,771) | bag/inventory | yes (75) |

Overlay close = red ✕ at (1183,82) (panel frame top-right) + Escape fallback.
The bottom back-circle (1258,771) does NOT close overlays.

## 3. Shop / egg gacha (91_shop)

- Categories: Toàn bộ / SALE / Xu Khóa; pagination 1·2·3.
- Price line verbatim: "Giá: 299 Xu vàng hoặc Xu khóa" (eggs also listed at 499).
- Eggs observed: Deadpool 299, Lữ Bố 299, Zoro 499/299, Mikasa 499/299, Doraemon 299,
  Gia Cát Lượng 299.
- Drop-rate text verbatim: "90% nhận ngẫu nhiên 1–5 Mảnh [Tank], 5% nhận trực tiếp Tank [Tank] LV1,
  5% nhận ngẫu nhiên: 10.000 Xu Bạc, 50 Topaz, 50 Mảnh Sắt, 5 Thủy Tinh Moonlight hoặc 5 Thạch Anh Mặt Trời".

## 4. Lucky wheel (93_wheel) — VIEWED ONLY, never spun

Kiểm toán M869 (2026-12-28) đối chiếu ảnh chụp `bbdark-shots/93_wheel.png` + dump `capture8_text/93_wheel.txt`:

- Vòng quay = ĐÚNG 12 ô (frmReward0..11), thứ tự trùng khớp bản local: Bích Kì Lân, Xu Vàng ×100,
  Bạc ×50000, **Vé VP ×5 (ô hồng, viền tím, hàng 1 phải)**, Hồng Bảo ×100, Mảnh Sắt ×100, Trứng Hulk,
  Thạch Anh ×20, Xu Khóa ×100, Tử Kì Lân, Phiếu đổi Skin ×20, và ô jackpot **"Thưởng Xu Khóa"
  (viền tím, hàng 2 trái = slot 11)**. Không có trứng nào trong vòng quay.
- "Vé VP × 3" trong dump KHÔNG phải giải thưởng — là số dư Vé VP của tài khoản capture hiển thị
  trong panel Đổi Quà (bản local đã hiển thị tương ứng qua `lblItemCnt`).
- 4 trứng Quan Công / Minion / Optimus Prime / Thạch Sanh là các dòng của panel **"Đổi Quà"** bên
  phải: icon + số lượng "1", giá "6" Vé VP, nút "ĐỔI"; phân trang dấu 1·2·3 + mũi tên.
  → Danh sách "16 giải" ở bản ghi cũ là đọc nhầm; vòng quay chỉ có 12 ô như trên.
- Trung tâm: nút "RÚT THƯỞNG", dòng "Vé quay 0/1", lựa chọn "✔ 1L" / "☐ 10L". Quỹ tích lũy 11750.
- Rule verbatim: "Mỗi lượt quay dùng 1 Vé Vòng Quay và cộng 50 Xu Khóa vào quỹ toàn máy chủ.
  Trúng ô Thưởng Xu Khóa sẽ nhận toàn bộ quỹ."
- CHƯA XÁC MINH: (1) Trứng Minion và Optimus Prime không có trong dữ liệu nguồn đã capture
  (netzone_events_catalog có 23 trứng, chỉ khớp Quan Công 2710030 + Thạch Sanh 2710037) — không thể
  thêm mà không bịa tankId/fragmentId/art; (2) số trứng/trang của panel Đổi Quà phía bản kia
  (3 trang × 4 dòng ≈ 12 trứng) khác với 23 trứng × 4/trang = 6 trang của bản local — giữ 23 trứng
  vì M831 đã kiểm chứng theo thể lệ công khai; (3) xác suất từng ô vẫn là phỏng đoán local (đều nhau),
  tỷ lệ thật của bản kia không bao giờ được capture.

## 5. Login-gift calendar (92_gift)

- Title "Tháng 12"; grid of days 1–31; day 3 = current/claimable; reward values seen: 5000, 40, 1, 1, 10.

## 6. Party / Tiệc Liên Trai (94_party)

- Buttons: "Quy Tắc", "Thưởng Giai Đoạn" (sub-buttons Xem / Quà).
- Milestone rewards at cumulative "Điểm Củi": 1266/50, 1266/200, 1266/500, 1266/1000 (each with claim icon).
- "Củi Lửa Trại 0/5" (reward ×10) and "Củi Lửa Trại 0/50".
- 9-cell grid of "1" (stage pips).
- M868 (2026-12-28) applied: milestones now use lifetime personal "Điểm Củi" 50/200/500/1000, claimable once per account; rewards mapped locally to Rương Lửa Trại packs 2001513/2001515/2001517/2001519. Still unverified: meaning of the captured "1266" row labels, per-milestone reward content on the reference panel, and exact 9-pip semantics (local rule: pips = floor(9×score/1000)).

## 7. Leaderboard BXH (95_bxh)

- Tier header "Thách Đấu"; scores 1635, 1585, 1565, 1425, 1295, 1275, 1095, 1035, 935, 865.
- Pagination "1/549"; secondary tab "Lực Chiến Pet".
- Rule verbatim: "0h ngày 1 hàng tháng sẽ tổng kết huy chương mùa giải, TOP 10 Chỉ Huy có điểm cao nhất đạt Thách Đấu."

## 8. Guild (96_guild)

- Tabs: Tổng / Room / Team / Guild / Chat ri…; sub-view "Team".
- Guild "LaLaLand" Lv.1; squads "LaLaLand 1"… "LaLaLand 9" listed Lv.1 with (—) contribution.
- Member rows: name, rank (Đội trưởng / Thành viên), contribution X/500.000 (one member 68.830/1.600.000),
  Online/Offline; buttons "In" (invite), "Chuyển đội của tôi".
- Observed contributions: 110, 270, 3.590, 499.960, 68.830, 499.950, 500.000, 114.440, 280, 1.540 (of 500.000).

## 9. VIP (99_vip)

- Header: name + "965 / 1.000" (points to next VIP); line "Tăng thành VIP2 được nhận 1 quà VIP2".
- VIP2 perk list verbatim: "-1 giây TG Hồi Sinh", "+1 Lượt Hồi Sinh", "0 Lượt thuê miễn phí",
  "+5% Xu, Bạc, EXP", "+5% Vật Liệu PB", "25 Thể lực thêm mới".
- VIP feature unlocks: "Khiên Chiến", "Càn quét", "Vòng Quay VIP".

## 10. Crystal boards — TÍNH NĂNG (101_features)

- Header: "Xu khóa: 32.437 · Mảnh: 0".
- Actions: "Bảng tinh thể", "Chế tạo", "Đổi tinh thể", "Bán tinh thể".
- Board management: "Các bảng trước", "Các bảng tiếp", "Bảng 1", "Bảng 2", "Thêm bảng",
  "Đổi tên", "Lưu bảng", "Hoàn tác"; sync state "Bảng đã đồng bộ."
- Crystal colors: "Tất cả / Đỏ / Vàng / Lam"; empty states "Chưa có tinh thể màu này trong túi.",
  "Tổng cấp: 0", "Chưa lắp tinh thể."; extras "Phương án đề cử", "Gán bảng".

## 11. Bag (102_bag)

- VIP card repeat (name, "EXP +10% Xu Bạc +10%"), "Ngăn khác", EXP bar 600/13000.
- Team line: "LaLaLand 2", "0%", "Giải Team: 0".
- Currency/item count row verbatim: 26,604 / 32,437 / 48,420,800 / 20 / 1 / 32 / 118 / 24 / 114 / 9 /
  25 / 28 / 34 / 25 / 22 / 24 / 22 / 28 / 20 / 19 / 22 / 16 / 22 / 3 / 1/1.

## 12. PVE chapter map (97_pve)

- Full-screen title "Chương 1-Bắt Đầu Trận Chiến"; world-map canvas with node markers.
- Node order observed: KHAI HÓA (active, orange), LÍNH ĐÁNH THUÊ GIAN ÁC + BOSS badge (unlocked),
  ĐỒN SẢM SET (locked), TRẬN CHIẾN QUYẾT LIỆT (locked), MỎ VÀNG (locked),
  ANH HÙNG CỨU MỸ NHÂN + BOSS (locked).
- Chapter nav: "TRƯỚC" (left), "SAU" (right, green); close = red ✕ top-right (1170,90).
- Battle nodes were NOT clicked (read-only constraint).

### 12.1 Kiểm toán M866 (2026-12-28) — đã triển khai đầy đủ, ghi provenance

Đối chiếu bản thực nhận: trang PVE chapter map đã được triển khai trọn vẹn trong
`www/html5/m81314_pve.js` (class `M81314Pve`), nối qua `m8_ui.js buildRoom()` khi
`roomType===4`. Các xác minh:

- **Tên node**: lấy từ `catalog.maps[mapId].name` qua `nativeText` (`m81314_pve.js:48`,
  fallback `Màn ${mapId}`). `CityTemplate_table` (52 hàng) KHÔNG có cột tên;
  `MapTemplate_table` (150 hàng) có `szMapName`/`szBossImage`. Allowlist 49 màn:
  `PVE_MAP_IDS` (`m81314_protocol.js`); cả 49 màn `nativeGeometryDecoded===true`.
- **Đối chiếu 6 tên node trong spec**: LÍNH ĐÁNH THUÊ GIAN ÁC→map 201 ✓,
  TRẬN CHIẾN QUYẾT LIỆT→205 ✓, MỎ VÀNG→203 ✓, ANH HÙNG CỨU MỸ NHÂN→206 ✓ (khớp chính xác).
  ĐỒN SẢM SET ≈ 'Đột kích sấm sét' (map 204) — khác biệt render của site tham chiếu, CHƯA XÁC MINH.
  KHAI HÓA — không có màn nào trong catalog trùng tên, CHƯA XÁC MINH (nhiều khả năng là
  ảnh tiêu đề chương của site tham chiếu, không phải tên node).
- **"TRƯỚC"/"SAU"**: là chữ trong ảnh (art word) của site tham chiếu. Bản ta dùng pager
  'Chương trước'/'Chương sau' + ảnh chữ `instance.word_prev/next_chapter_t` và nút
  `public.btn_prev/next_s2_l` (`chapterPager()`, testId `pve-prev/next-chapter`).
- **Nav chương 1–9**: `render()` lặp 1..9, testId `pve-chapter-N`, tiêu đề từ
  `PVE_CHAPTER_TITLES`. Chương trong nav = `CityTemplate.nCountryId` qua `pveCards`
  (states 4/5/1/2/3 → chương 1..5 theo `PVE_CHAPTER_LAYOUT`); Trường `maps[].chapter` trong
  catalog là id 6 chữ số mỗi màn, KHÔNG phải chương nav. Chương 1 khóa chế độ Khó
  ('Chương 1 chỉ có màn thường.'); nút 'PvE tổ đội' chỉ hiện ở lobby.
- **Badge BOSS**: không có chuỗi 'BOSS' nào trong frontend PVE — badge/nhãn trạm được
  "nướng" sẵn trong ảnh trạm gốc (`zh_CN/mapres/${city.szGuiImage}`), đúng theo comment
  `renderStation`: không phủ caption/marker HTML thứ hai. (World boss là tính năng riêng,
  `m81330_protocol.js isWorldBossScene`.)
- **Chuỗi nạp catalog**: `www/html5/m81314_assets_catalog.json.gz` → `loadPveCatalog()`
  (`m81314_assets.js`, bắt buộc `schemaVersion===1` + `source.m6CatalogSha256`, cache theo URL);
  gọi từ `m6_assets.js:195` (qua `pveCatalogUrl`) và `m7_assets.js:147` (sidecar menu).
  `mergePveCatalog` quản trị sidecar: bắt buộc đủ đúng 49 map ('Danh sách 49 màn PvE không
  khớp.'), bảo vệ luật combat ('Không cho sidecar thay luật combat cũ'), chỉ cho ghi đè
  tài nguyên khi duyệt trước (explicitOverride + expectedBeforeSha256).
- **`catalog.ui`** đủ khóa render dùng: `chapters, helper, materials, portraits, pveResults,
  selectionHeads, shop, worlds` (render dùng `ui.worlds[chapter]`, renderStation dùng
  `ui.chapters[cityId]` + `ui.pveResults.grades[value]`).

## 13. Network surface (closed)

Only 7 real API endpoints: POST /api/login, GET /api/ladder, POST /api/play-entry,
POST /api/session, GET /site/fleet.json?v=37, GET /assets.bin, GET /battle.html,
plus ~348 GET /p/<40-hex>.bin asset chunks. Zero WebSocket; no per-panel REST API —
every panel is client-rendered from fleet.json + .bin inside client.js (2,155,534 B).
Cookie: bbdark_html5_bb_web_session (HttpOnly/Strict/Secure). Cloudflare blocks bare curl
(403) — headless Chrome required. el.click() is useless on the canvas UI; all navigation
is page.mouse.click at pixel coordinates.

### 13.1 Xác nhận M867 (2026-12-28) — bề mặt mạng của server nhà mình

Reference chỉ cần 7 endpoint và zero WebSocket vì mọi panel render từ fleet.json + .bin ngay
trong client.js. Server nhà mình (server/app.py) đi kiến trúc khác, đã xác nhận đủ cho toàn bộ
tính năng đã port:

- HTTP JSON API cho account + panel: `/api/login`, `/api/session`, `/api/logout`
  (app.py:586–598) và các endpoint hành động theo panel đã đóng (§3–§11):
  `/api/wheel/spin`, `/api/giftcode/redeem`, `/api/checkin/claim`, `/api/vip/activate|claim`,
  `/api/garage/convert`, `/api/inventory/sort`, `/api/quests/claim`, `/api/friends/*`,
  `/api/halos/unlock`, `/api/guild-war`, các `/api/netzone-*/status|action`.
  Không có REST riêng cho từng panel kiểu reference — mỗi panel gọi endpoint hành động
  của nó và đọc trạng thái qua session/state có sẵn.
- Realtime: `/html5/ws` (app.py:254) cầu nối WebSocket trình duyệt → native game TCP
  `127.0.0.1:49119` qua `html5_bridge.handle_websocket` + `TCP_NODELAY` (app.py:65, 682–689).
  Khác reference (zero WebSocket) vì trận đấu của mình do server native quyết định;
  cổng deploy luôn kiểm tra kết nối trận active trước khi restart.
- Asset: phục vụ tĩnh từ `www/html5/` với quy tắc cache theo `v=` (app.py:86–88);
  catalog dạng gzip JSON có sha256 pin (m81314_assets_catalog.json.gz…) thay cho
  ~348 chunk `.bin` của reference. Health check: `/health` (app.py:351).

Kết luận: không có endpoint nào của §13 còn thiếu tương ứng bên mình; §13 đóng.

## 14. Capture caveats

- LEAGUE and HUẤN LUYỆN clicks produced no overlay in the headless session (screenshots show
  bare lobby). LEAGUE is ranked-match entry (queue → battle; deliberately not entered).
  HUẤN LUYỆN overlay unconfirmed — re-capture with adjusted coords if needed.
- The lobby marker /Nhận thưởng nào/ can coexist with canvas-only panels; "back-in-lobby"
  detection is necessary but not sufficient for those panels.