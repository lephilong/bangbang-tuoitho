# M880 — khoảng cách UI theo callsite Dark đang chạy

## Nguồn và giới hạn

Đối chiếu chỉ đọc với `E:\ToolLo\KiemTien\bbdark-shots\client.js`, 2,155,534
byte, SHA-256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`;
và `ui-json.bin`, SHA-256
`8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`. Offset là
ký tự đã giải mã của bundle một dòng. Descriptor trong catalog local được so
tree trực tiếp với JSON nguồn khi có. Đây là bằng chứng UI/client; không suy ra
luật settlement, kinh tế hoặc matchmaking ẩn của máy chủ.

## Hai chỗ sửa UI có callsite và component gốc khớp rõ

### Trung tâm sự kiện

Active class `S6=class extends Ye` ở offset `1,960,051–1,964,104`, component
`ActivityCenterFrame`, slice SHA-256
`54776dbe3178fb9116d3bf4bb99d9e0182c79f9ad4d52af8b592d76ebccdf2b9`. Descriptor
`mxml.main.ActivityCenterFrame` 812×512, SHA-256
`94212f381120f3e3b4b29a73c019e6c5649334a9aae58087c3aa7f8a30ce5301`; item
`ActivityCenterItemFrame` 184×77, SHA-256
`89c822b8e8b7730cc2cbe3dd4aeab3781a87a1a9b28f64ed05f38b18bf05a4a9`. Hai tree
khớp nguyên bản với `m834_gifts_catalog.js`.

- Frame: `lstAct` x47/y83/204×392; `vboxQuest` x283/y76/476×406; `btnGoTo`
  x462/y450/100×33; `btnClose` 24×24, right14/top33. Item có `chighlightbutton1`,
  `imgState`, `lblActName` y23, `lblTime` y36.
- Active class chỉ ẩn `cbSelected`, `_ActivityCenterFrame_Text3` và
  `lblTimeCount`; danh sách, panel nội dung và nút đi sự kiện vẫn là node gốc.
  Mỗi hàng dùng `ActivityCenterItemFrame` và state `SELECTED`. Nội dung lấy từ
  bảng Activity: tên/loại, cấp, `szTimeDesc`, `szDesc`, reward ID trong
  `szDropItems`.
- `ut(root,lstAct,230,83,392,77)` tạo thanh cuộn gốc bên cạnh list: x230/y83,
  cao392, bước cuộn77. Đây không phải lệnh đổi kích thước list.
- Gate UI quan sát được chỉ cho điều hướng BXH khi `rankWindow` hoạt động,
  Lửa trại khi `darkBonfire` có dữ liệu, và Mysterious Store khi
  `darkMysteryShop` có dữ liệu; còn cần phase lobby và đủ `nLevel`.
- Sai khác local: `M834Activities.initExtra` ẩn `lstAct`, `vboxQuest`, `btnGoTo`
  rồi dựng panel `m856-*` mới. Gắn lại native nodes/renderer và giữ adapter
  điều hướng local là mục UI M880. Client Dark chỉ cho 3 route nêu trên; không
  dùng gate này để xóa các route local còn lại.

Stylesheet nguồn SHA-256
`aa6ea5c91c2fe6df00c8c4da718328599b444e14a3ae096c0b11a99912140abd`; selector
`.dark-scroll-track` ở offset48,807 dùng track absolute z3 rộng18, nút18×18 và
hover brightness. Không gán kích thước thanh cuộn lên `lstAct`.

### Tìm phòng và đổi mật khẩu phòng

Controller room `co=class{` ở offset `1,135,658–1,231,847`, slice SHA-256
`64238526e8b9dd91f81234b03d01ced9789b2e3ddccf9d49223a1f7bce195b1d`. Các
handler mở/find/edit nằm khoảng offset `1,142,924–1,150,000`.

- `mxml.gameroom.FindRoomFrame` 358×258, SHA-256
  `c22333efd0baaa4e19aaf7a03e83acb20f9a41b23f5f1ac77ccfc1275f19649d`:
  `txtRoomId` giữa, y82, 210×35; `txtPassword` giữa, y148, 210×35;
  `btnConfirm` giữa, cách đáy17; close right/top15.
- `mxml.gameroom.EditRoomPasswordFrame` 358×258, SHA-256
  `d1d15a96a544b4233da2d0bb2587422680d9c4009199fe99c2e98927baeb614e`:
  `txtPassword` giữa, y111, 210×35; `btnConfirm`, `btnClearPwd`; close right/top15.
  Hai descriptor nằm trong JSON nguồn nhưng không có trong
  `m826_room_catalog.js`, dù catalog cùng ghi `uiSha256`.
- Active `openFind` mở component gốc, chỉ nhận chữ số, Enter gọi `btnConfirm`,
  submit `joinRoom(roomId,password)`. Password gốc là số unsigned từ1 đến
  4,294,967,295. Khi tạo phòng, password input bị khóa đến khi checkbox nguồn
  được chọn; giá trị không dùng là0. Nút xóa password gửi0.
- Sai khác local: `m817_room_access_ui.js` dựng Box1 390×310, ô code 6 số và
  password text1–16 ký tự; edit cũng dùng cùng hộp dựng. Root yêu cầu giữ
  contract local hiện hành (password string1–16, chuỗi rỗng để xóa), không đổi
  backend/protocol/hash/rate. M880 chỉ thay shell/binding sang hai descriptor
  gốc; phải giữ rõ đây là adapter khác input rule gốc, không áp số nguyên nguồn
  lên API local.
- `m826_room_ui.js` đã dùng descriptor `PvpCreateRoomFrame` 472×484
  (`192fd82910e58dbfb7571e55775271df92a158ac07f019b98d5457340f0caee4`); đợt
  này không cần thay form tạo phòng.

## Các sai khác đã thấy, chưa được đổi thành yêu cầu nghiệp vụ

### Kiểm tra provenance glyph của hộp thoại mật khẩu

Đã đối chiếu các ảnh embed với descriptor nguồn `ui-json.bin` và các bản
resource cục bộ trong `E:\WEMAKE\BangBang`. Không dùng URL `/p/<hash>.bin`;
không có lần tải lại nào trong kiểm tra này.

- Ảnh `word_delroompassword_t` được embed trong `EditRoomPasswordFrame` có
  SHA-256 nguồn `4d1601d588ee1b4399524bf23b89fb442159cd87a5eb1b381d59a40ad8048548`.
  Ba bản cùng tên ở `official_rez`, `bangbanglight_cache/named_full` và
  `bb_light_server/netzone_harvest/named` có SHA-256
  `73e98c3b1411d4e1d9aaebf8eb0af2e1c14ee1a8c0c086b6e42784170728e3b4`, nên là
  revision khác và không được xem là ảnh gốc byte-identical.
- Quét hash chính xác trên 28.167 file PNG trong `bangbanglight_cache`,
  `bb_light_server`, `official_rez` và `reports\\bangbang-team` không tìm thấy
  file khớp SHA nguồn nêu trên. Glyph này hiện chưa xác minh được cục bộ; giữ
  cách fallback/giao diện hiện tại, không thay bằng bản `73e98c3b...` nếu cần
  khớp nguyên ảnh Dark.
- Hai đường dẫn source không có file standalone nhưng có alias đã được ghi
  trong `m824_native_ui.js`: `title_setroompassword_t.png` →
  `button_title_roompassword_t.png` (SHA-256
  `7b80e595163e436a0049bac1cc2d58de1aebd943a6281f9ca75cfeb3bab88683`) và
  `word_pleaseinputroompassword_t.png` → `word_inputroompassword_t.png` (SHA-256
  `788e61f5e3e31d67810d179ff0f4e78f0ae59bc7a5aad4220270201b4b621be9`). Đây là
  alias hiển thị, không phải tuyên bố rằng byte dưới tên source ban đầu đã tìm
  thấy.
- Các file `title_findroom_t.png`, `label_goroomid_t.png`,
  `word_inputroompassword_t.png`, `button_title_roompassword_t.png`,
  `button_window_red.png`, `title_confirm_green_t.png`, `window_button_bk.png`
  và `tip_msg.png` có trong `official_rez`; riêng ảnh cần xét strict-byte vẫn
  phải so SHA với embed nguồn trước khi gọi là trùng bản Dark.

- Mysterious Store active class `kk=class extends Ye` ở offset
  `1,525,345–1,528,537`, slice SHA-256
  `331426a1d1b74f5b28dec7622737ef53efe62c721c1cb6223201594ea2af665f`. Nó gắn
  frame 816×551; 6 item 254×194 ở x20/272/524 và y107/297. Native Buy guard
  period/pending/sold-out rồi gọi `mysteryBuy(period,slot)` trực tiếp. Không có
  callsite `StoreItemBuyAskFrame` trong bundle. Project đã dùng đúng frame/cells,
  nhưng `M832Meta.confirmMystery` thêm hộp xác nhận riêng. Giữ hộp này nếu cần
  cho giao dịch preview/apply local; ghi đây là khác UX. Không tuyên bố hộp đó
  là dialog gốc hoặc lắp descriptor chưa thấy active callsite.
- Bonfire active class `Ik=class extends Ye` ở offset
  `1,528,537–1,545,430`, slice SHA-256
  `6bf4adcc7ef4349c6e04d757e018821b6fad9ae17f2ee89c2447eb04b0887282`, dùng
  `BonfireActFrame` 824×526. Native `lstQuest` rộng328; row
  `BonfireQuestRender` rộng330, bước y65; track x775/y120/h174/bước65. `boxReward`
  rộng330/cao54 với thanh ngang x87/y491/h55/bước326. Local `initBonfire`
  hiện đặt list width350 và thêm chín pips ở y530; đây là khác biệt nhìn thấy
  được, nhưng parent yêu cầu để sau khi Activity/room được kiểm tra.
- Active PvE room finder class `r6` ở offset `1,842,762–1,860,043`, slice SHA-256
  `65ff17ac8cd121d60c151ed435d3b421ecf52cfb3a92cb16b787dbac8d90e787`. Method
  `findTeam` bắt đầu1,845,564; `mountFinder`1,846,762; `paintFinder`1,848,668
  đến1,852,475. Parent UI là `mxml.instance.StationFrame`, descriptor 1018×618,
  SHA-256 `ff583f7b7c35f247f6a2984d621006ebcb3009db777d24f4495605d8eefd3b7e`.
  `lstRoom` x26/y77/483×288, rowHeight36, page buttons x223/x266 y367;
  quick-join x546/y433/198×48; create x515/y493/124×46; find x650/y493.
  Renderer `mxml.gameroom.PveRoomListSmallItem` descriptor 471×28, SHA-256
  `09426ccb55f5d2d6bc84cca4a376debe087aecfee19e99ddde09ba2a5ad4ef63`; fields
  `lblRoomId` x2/w36, `lblRoomName` x56/w131, `lblMapName` x186/w100,
  `lblPlayerNum` x285/w50, `imgLock` x37. Active class sets row height36 and
  displays room id/name/map label/playerCount/maxPlayers; rows for selected map
  come first.
- Native list data is `snapshot.play.rooms` and `liveScenes`, both filtered to
  `roomType===4`. Quick-join selects the first unvalidated room under capacity
  on the selected map or creates a team. A normal open row calls
  `joinRoom(roomId)`; running rooms use `observeScene(sceneId)`; validated rooms
  open native `FindRoomFrame` with the room id. UI action gates include the
  mutable/live guard, full observer slots, and `waitingCanNotIn` state. These are
  client-observed presentation/route conditions, not a claim about hidden
  server authorization.
- This is a verified native UI gap, but current local data/protocol is not
  compatible: current public JSON has no room-list array, while local `RoomHub`
  exposes coop rooms as type3 and the native finder consumes type4. Do not make
  fake rows from the selected map, cast type3 to type4, or wire the native join
  calls to a different local room contract. A separate authenticated room-list
  API and explicit join/watch mapping must be designed and verified before a
  PvE finder can be called playable. Existing local create-by-code flow remains
  distinct; the UI-only port is blocked pending that contract.

Không kiểm tra authenticated endpoint, không gọi thao tác ghi, không đọc audio
hoặc thử giải mã protected bundle. Mọi protocol/API dự án cần giữ phân biệt với
binding client Dark công khai.
