# M879 — chỉ mục nguồn client Bang Bang Dark theo miền

## Phạm vi nguồn

Chỉ mục này định hướng lượt rà mã tiếp theo, không tuyên bố đã khôi phục toàn
bộ luật máy chủ. Bundle công khai đã lưu là
`E:\ToolLo\KiemTien\bbdark-shots\client.js`, 2,155,534 byte,
SHA-256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`.
Các số dưới đây là offset ký tự đã giải mã trong bundle một dòng; tên class
không phải bằng chứng rằng toàn bộ backend/luật tương ứng nằm trong bundle.
Danh mục descriptor riêng `ui-json.bin` có SHA-256
`8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`.

## Mục lục theo miền

| Miền | Điểm vào client Dark đã thấy | Binding/hợp đồng quan sát được | Đối chiếu với code dự án và phần chưa thể kết luận |
|---|---|---|---|
| PvP/phòng | `PvpCreateRoomFrame` marker 1,146,344; `ResultPvpBroadFrame` 1,996,788; `RoomFrame` marker có trong bundle. | Các marker nhận diện màn tạo phòng/kết quả; không xác lập matchmaking, mật khẩu, quyền chủ phòng hay thưởng phía server. | `server/multiplayer_rooms.py`, `www/html5/m811_room_access_ui.js`, battle/socket modules là code dự án. So sánh framing và UI tiếp theo với component descriptor/ảnh Dark; không suy ra policy server từ tên frame. |
| PvE/Boss/tổ đội | `PVESweepFrame` marker 1,857,333; `ResultPveSecondFrame` marker 741,982 và 1,996,765. | Có bằng chứng về sweep/kết quả PvE UI; bundle này chưa xác minh policy tổ đội, settlement hoặc AI PvE server. | `server/pve_*`, `server/multiplayer_rooms.py`, `www/html5/m8_pve*` là implementation local. Cần tiếp tục đối chiếu màn, request/response có thực tế quan sát được, và giữ luật chưa có nguồn riêng. |
| Guild/Team | Active Dark BXH: `gw` 1,030,745–1,034,140, `Vw` 1,090,031–1,097,032. Descriptor `mxml.clan.CorpsFrame` và `ClanMyInfo` có trong catalog gốc. | BXH query: `cGuildList.php?p=page+1&li=10`; Team: `cTeamServerList.php?p=page+1&li=10&s=level`. Row bindings và source CSS grid được ghi trong `DARK_ACTIVE_RANK_SOURCE_M872.md`. | `server/guild_protocol.py`, `www/html5/m836_guild.js`, `m82_leaderboard.js`. API/list geometry đã được đối chiếu; quyền, grant, mua lại và thưởng Guild không suy ra từ descriptor/client UI. `M836_GUILD_NATIVE.md` là Netzone lineage, không gọi mọi rule đó là Dark gốc. |
| Xếp hạng | Active renderers `gw`/`Vw`; function `dw` 1,027,025–1,027,619; loader `gs` 1,027,720–1,028,736; tab builder `im` 1,029,125–1,030,195. | `crankquery.php`: ranked `rt=4`, stars `rt=11`, tank `rt=10`, pet `rt=7`; own-rank query `ccharrankquery.php`; Guild/Team routes ở hàng trên. `romantic` chỉ render notice, không query. | Local support/status khác nhau theo tab; xem `DARK_ACTIVE_RANK_API_M872.md`. `SummerRankFrame`/`ClanRankListFrame` là descriptor AS3 không được active bundle dùng, không mount chúng làm parity target. |
| Shop/giao dịch | `ShopFrame` marker 909,117 và 1,756,682; source purchase binding `mo` tại 1,500,623 (slice/hash và dialog trong `DARK_PURCHASE_SOURCE_M872.md`). | Normal Shop có `ItemBuyAskFrame` và avatar goods frame; source xác minh binding UI, không chứng minh server quote/giá được tái tạo bằng client. | Local prepare→confirm→apply và C250 là code/hợp đồng dự án được QA riêng. Chưa gọi giá, offer hoặc economy local là luật Dark server. Source dialog/art hashes ở `DARK_PURCHASE_SOURCE_M872.md` và `BB_DARK_SHOP_NATIVE_SOURCE_M871.md`. |
| VIP | `VipPrivilegeFrame` marker 1,519,548; `VipViewFrame` 1,522,320; rank VIP decorators `Tr`/`em` (xem `DARK_ACTIVE_RANK_SOURCE_M872.md`). | S1016 mang các trường VIP hiện tại trong capture đã kiểm tra; không có S1049 ở metadata phiên đó. UI/expiry decoration không chứng minh mua, gia hạn hoặc tích điểm. | `server/netzone_meta.py`, `server/character_info.py`, `m832_meta.js`; xem M874. Local eligibility/account fields được test, nhưng grant/renewal/event lifecycle gốc chưa xác minh. |
| Vòng quay/sự kiện | `ActivityCenterFrame` marker 1,960,095; `ActivityCenterItemFrame` 1,961,310; `SigninAwardFrame` 1,242,913. Không tìm thấy class `Roulette*` bằng tên trong bundle đã lưu. | Activity/sign-in UI marker không đủ chứng minh pool, odds, pity, kỳ hoặc reward server. Bảng `RouletteTemplate` dự án không có cùng vé 3205528 của wheel chuyển thể. | Local routes gồm `/api/events/status`, `/api/wheel/spin`, `/api/checkin/claim`, `/api/netzone-events/status` và `/api/netzone-events/action` (`server/app.py`). Luật wheel/MysteriousStore vẫn là evidence/config gap; xem `M841_WHEEL_MYSTERY_RULES.md`, `ROULETTE_RANK_AND_TOOLS.md`. |
| Nhiệm vụ/điểm danh | `MainQuestesFrame` marker 1,236,436; SignIn ở hàng trên. | Static bảng/consumer dự án có source evidence riêng trong M840; active capture không mở ra mọi quyết định grant/reset của server. | `/api/quests`, `/api/quests/claim`, `/api/checkin/claim`; `server/netzone_meta.py`, `server/netzone_events.py`. Phân biệt rule từ bảng cùng dự án với lịch/config chuyển thể. |
| Thư/gift | `EmailFrame` marker 1,504,317. | Marker xác nhận màn thư, không phải hợp đồng mail/grant server. | Mail/gift local chạy qua `server/offline_mail.py`, `/api/giftcode/redeem` cùng các handler `/api/netzone-gifts/*`; M873/M840 ghi QA và idempotency. Không lấy UI làm bằng chứng mọi gift source được hỗ trợ. |
| Bạn bè/xã hội | `FriendsFrame` bắt đầu offset 1,232,635; `playerOptions` vùng 870,657. Popup descriptor `FriendsOptionFrame` hash `d64ec1e2dbb2222f112e3cd2e994c5b1c82d6079834a6fadee617b4a9d6ed497`. | Native input `addRelation(displayName, type)` gửi protocol 701; protocol 702 dùng UUID + relation type. Cách server resolve display name sang UUID không nằm trong bằng chứng client này. | `server/social_quests.py`, `/api/friends/search?exact=1`, `/api/friends/add`. Exact lookup là adapter local; UI phải từ chối 0/nhiều kết quả, chọn đúng một ID, không tự chọn kết quả đầu. Xem `M879_FRIEND_OPTIONS_SOURCE.md`. |

## Quy tắc dùng chỉ mục

- Dùng descriptor/catalog/hash để sửa diện mạo; dùng call site, packet/data
  binding thực thấy được để mô tả hành vi client. Không suy diễn hidden-server
  selection, odds, reset, settlement hoặc authority từ animation/label/UI.
- Các endpoint `c*.php` ở BXH là endpoint của client Dark public được lưu. Các
  `/api/*`, Python module và C250 ở cột dự án là adapter/runtime local, không phải
  endpoint Dark. Cần ghi nguồn từng giao kèo thay vì gộp hai phía.
- Để mở rộng, trước tiên trích một call slice nhỏ quanh từng marker, ghi offset,
  hash của slice và trường/packet thật; sau đó đối chiếu call site local tương
  ứng. Nếu source chỉ có UI hoặc public response không expose rule, đánh dấu
  “không xác minh được” và giữ cấu hình riêng đang công bố.

Nguồn chi tiết đã được phân tích: `DARK_ACTIVE_RANK_SOURCE_M872.md`,
`DARK_ACTIVE_RANK_API_M872.md`, `DARK_PURCHASE_SOURCE_M872.md`,
`DARK_FRIENDS_TREE_M878.md`, `M879_FRIEND_OPTIONS_SOURCE.md`,
`M840_ORIGINAL_EVENT_RULES.md`, `M841_WHEEL_MYSTERY_RULES.md`,
`ARENA_EVENTS_P.md` và `ARENA_EVENTS_Q.md`.
