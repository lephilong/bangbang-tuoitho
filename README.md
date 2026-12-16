# Bang Bang Tuổi Thơ — HTML5 Edition

Phiên bản Bang Bang HTML5 + Python Server (`app.py`, `sixcube_server.py`, `multiplayer_battle.py`, `html5_bridge.py`) tối ưu cho cả chơi offline/LAN và triển khai VPS qua Cloudflare Tunnel.

> **Lưu ý nhánh cũ:** Mã nguồn TypeScript + Colyseus + Canvas 2D trước đây được giữ nguyên tại nhánh [`legacy-ts-colyseus`](../../tree/legacy-ts-colyseus).

## Tính năng chính

- **Backend Python đa luồng + C API / SQLite WAL:**
  - `server/app.py`: HTTP/1.1 keep-alive + `TCP_NODELAY`, phục vụ pre-compressed `.gz` (bao gồm Ruffle `.wasm` và catalog JSON), WebSocket bridge (`server/html5_bridge.py`), API đăng nhập/đăng ký, điểm danh, giftcode, vòng quay, VIP, bang hội, rank, bạn bè và PvE/World Boss.
  - `server/sixcube_server.py` & `server/multiplayer_battle.py`: Mô phỏng Robo 5v5, AI ProV3 (`bot_elite.py`), bản đồ 101/19/20, kỹ năng đầy đủ của toàn bộ tank & skin (`A`, `S`, `SS`, `SSS`), vòng sáng (`halo`), tinh thể (`crystal`), quân hàm và tối ưu tick runtime (~15ms/tick cho 5v5).
- **Client HTML5 (`www/html5/`):**
  - Renderer WebGL2/WebGL + Canvas2D (`sprite_surface.js`, `battle_view.js`) 60 FPS với prewarm GPU texture, preloading Ruffle WASM (`m82_swf_player.js`, `m8_assets.js`), batching gói tin không nghẽn cuối trận (`m4.js`, `net.js`).
  - Hiệu ứng skin & vòng sáng động ngoài sảnh/Gara/Postmatch (`m8_assets.js`, `m8.css`, `m8_garage.css`, `m812_halos.js`) và hòa trộn ánh sáng cộng (`additive`) + hiệu ứng thở cho skin PNG & vòng sáng kép trong trận (`m83_battle_halo.js`, `battle_view.js`).

## Cấu trúc thư mục

- `server/` — Máy chủ game Python (`app.py`, `sixcube_server.py`, `multiplayer_battle.py`, action handlers cho từng tank).
- `www/html5/` — Client HTML5 ES modules, CSS, catalog cấu hình.
- `www/html5/m81314_assets_catalog.json.gz`, `www/html5/m6_asset_catalog.json.gz` — Catalog nén sẵn (tránh vượt giới hạn kích thước file đơn của Git).

> **Tài nguyên media dung lượng lớn (~3 GB):** Các thư mục sprite/atlas/SWF đã giải nén (`www/rez/`, `www/html5/assets*/`, `*.wasm`) và database runtime (`data/bangbang.sqlite3`) không đưa lên Git; đồng bộ trực tiếp từ gói cài đặt hoặc VPS khi triển khai.

## Chiến Guild Việt Dã (thử nghiệm)

Trong sảnh, mở **Lãnh Thổ Chiến**. Năm thành viên cùng đội Guild đăng ký;
chủ hội, phó hội hoặc đội trưởng chốt đội hình. Máy chủ ghép hai Guild riêng
biệt vào bản đồ Việt Dã có sẵn, không thêm bot. Lịch thử nghiệm mở cả ngày.
Chiếm cứ điểm đạt 1.000 điểm hoặc hết 10 phút để quyết định kết quả.

Đội thắng giành lãnh thổ; hòa giữ chủ sở hữu hiện tại. Trận bị hủy hoặc máy
chủ khởi động lại không đổi chủ đất và không tạo kết quả thắng/thua. Kết quả,
điểm đội (thắng 3, hòa 1) và biên nhận từng người dùng cùng giao dịch SQLite
với checkpoint trận. Tiền/vật phẩm thưởng chưa cấu hình trong đợt thử nghiệm.

Các phép thử hồi quy chạy không cần dữ liệu người chơi thật:

```bash
python -m unittest discover -s tests -v
```

Khi triển khai thay đổi HTML5, cập nhật mọi cache-bust và meta
`bb-runtime-build` trong `index.html`, tạo lại `.gz` cho từng tệp thay đổi
và `index.html.gz`, rồi kiểm tra build thực nhận trên domain.

## Khởi chạy nhanh trên VPS / Linux

1. Giải nén các catalog `.gz` trong `www/html5/` (nếu cần bản chưa nén) và đặt gói `www/rez/`, `www/html5/assets*/`, `data/bangbang.sqlite3`.
2. Chạy server:
   ```bash
   python3 -I -B -X utf8 server/app.py --html5-local --native-port 49119 --port 3300 --bind 127.0.0.1
   ```
3. (Tùy chọn) Mở public qua Cloudflare Tunnel ổn định với IPv4 QUIC:
   ```bash
   cloudflared tunnel --no-autoupdate --protocol quic --edge-ip-version 4 run --token <TOKEN>
   ```
4. Hoặc trên Windows local: chạy `Choi_Ngay.bat`.

## Tiến độ nhiệm vụ theo trận (11/12/2026)

Nhiệm vụ cường hóa đọc cấp `stth_level` thực của tank. Nhiệm vụ PvE nhận
ngày thắng từ checkpoint được quyết toán; nhiệm vụ Đấu Trường/Boss chỉ tính
trận đã kết thúc hoặc sát thương Boss được ghi nhận trong ngày Việt Nam.
Lịch sử ngày trước không tự hoàn thành nhiệm vụ của ngày mới. Với các bản
lưu PvE/Boss cũ chưa có dấu ngày, chơi và hoàn thành điều kiện một lần trong
ngày hiện tại để cập nhật tiến độ. Mức thưởng và dữ liệu sở hữu không đổi.

## HUD, skin và Phúc lợi (11/12/2026)

HUD dùng hình gốc, hiển thị HP/MP rút gọn kèm giá trị đầy đủ khi trỏ chuột,
viền cảnh báo máu thấp, màu ping và thông báo kết nối lại. Hiệu ứng chân dung
phối màu cấp skin với vòng sáng đang trang bị; ngừng vẽ khi nằm ngoài màn hình.

Phúc lợi có thêm Nhiệm vụ và Tiếp tế, dùng sáu nhiệm vụ và bốn công thức
đã cấu hình. Giá và thưởng giữ nguyên. Vòng quay công bố tỷ lệ theo trọng số
máy chủ. Nhiệm vụ ngày và lượt miễn phí làm mới lúc 00:00 giờ Việt Nam.
API đổi gói nhận `operationId` tùy chọn; biên nhận và ví cùng commit trong SQLite.
Khi client đóng/reset socket trong lúc server gửi trả lời, server dọn phiên
và lưu trạng thái như khi ngắt kết nối bình thường; lỗi IO khác vẫn được báo.
Giao diện lưu mã này theo nhân vật trước khi gửi, cho phép gửi lại sau mất
phản hồi hoặc tải lại trang mà không thu phí lần hai. Luồng Gara cũ vẫn dùng được.

Kiểm thử giao diện bằng Chrome/Playwright (tạo tài khoản QA riêng):

```bash
BB_TEST_URL=https://bangbang.goltong.io.vn python tests/browser_hud_events.py
BB_TEST_URL=https://bangbang.goltong.io.vn python tests/browser_pvp_hud.py
```

Bài thử chủ động làm mất một phản hồi đổi gói để kiểm tra gửi lại, nên một
`net::ERR_FAILED` dự kiến được tách khỏi lỗi thực tế. Kích thước mobile được
mô phỏng trong trình duyệt; không thay thế kiểm tra trên thiết bị thật.

## Hiệu ứng skin và vòng sáng gốc

Skin dùng animation thân, đạn, kỹ năng và hiệu ứng trong bộ tài nguyên gốc.
Vòng sáng là trang bị riêng; không tự lắp vòng theo màu/bậc skin. Khi chưa
trang bị vòng sáng, hiệu ứng master chỉ hiện ở cấp tank6, theo quy tắc `LEVEL=6`
trong danh mục nguồn. Các lớp này chỉ phục vụ hiển thị, không sửa buff hay chỉ số.

Chân dung và vòng sáng chạy timeline gốc24FPS. Đã bỏ các hạt sáng, nhấp nhô,
quét sáng và tăng độ sáng bằng CSS/canvas được thêm chung cho nhiều skin.
Trong trận mỗi movie vòng sáng được vẽ một lần, giữ tỷ lệ và alpha nguyên gốc;
không tự thu vòng skin phụ hay vẽ thêm một lớp ánh sáng chồng lên bản gốc.
`clearEffect` tắt lớp vòng sáng; vòng đã trang bị được ưu tiên hơn master.
Tùy chọn giảm chuyển động của thiết bị vẫn được tôn trọng.

```bash
node --test tests/skin_fx_presentation.mjs
node tests/default_tank_fx.mjs
```

Kiểm tra danh mục:323 ngoại hình skin sẵn sàng,10.314 tham chiếu tài nguyên,
5.380 tệp nguồn/atlas trên máy chủ đều tồn tại và khớp dung lượng. Hai skin
Xạ Thủ Bóng Đêm (Mikasa) và Xe Bí Ngô II vẫn chưa có đầy đủ binding đã xác minh;
không mở cờ hỗ trợ hay thay hình giả. Các ngoại hình theo cấp của Lạc Long Quân
và Nữ Thần Thời Gian dùng lựa chọn riêng đã có, không phải vật phẩm skin mới.

Trang QA `tests/skin_fx_preview.html` xem các bậc skin bằng tài nguyên thật.
Nút phát animation chỉ dành cho trang QA để kiểm tra khi trình duyệt đang
bật giảm chuyển động; không đổi cài đặt hệ điều hành hay hành vi game thật.

## Sảnh và HUD theo bố cục tham khảo (14/12/2026)

Sảnh có khung chat Tổng/Room/Team/Guild ở góc trái dưới, dùng API chat hiện có.
Cụm phúc lợi chuyển lên phía trên bên phải; VIP, League và Boss nằm ở hai bên,
giữ nguyên các chức năng đang có. Icon phúc lợi SVG được vẽ mới, không phải bộ
icon gốc của bản tham khảo. Thanh thông báo dùng bố cục gọn khi chiều cao thấp
để không đè lên ví hoặc sự kiện.

Desktop giữ kích thước điều khiển gốc. Khi cửa sổ nhỏ hơn khung 1000×600,
toàn bộ khung thu nhỏ đồng đều và căn giữa, có khoảng trống ở hai bên hoặc
trên/dưới. HUD, minimap, tooltip và tọa độ ngắm dùng cùng hệ tọa độ; logic
chiến đấu và camera theo dõi không thay đổi. Các panel lớn hơn dùng kích
thước tối thiểu riêng. HP/MP dưới 100.000 hiển thị số đầy đủ trong thanh máu.

```bash
node --test tests/lobby_hud_layout.mjs
python -m unittest discover -s tests -v
python tests/preview_lobby_hud.py
```

Trang kiểm tra tại `http://127.0.0.1:3417/__qa/index.html` dùng M8UI, RoboHud
và hàm resize/input thật với dữ liệu QA cục bộ. Có kiểm tra biên, vùng chồng
lấn và tọa độ ngắm ở các kích thước desktop, ngang và dọc. Trang này không
kết nối tài khoản/game server thật; chỉ tải ảnh công khai còn thiếu từ domain
của dự án và lưu vào cache cục bộ. Không thay thế kiểm thử một trận đầy đủ.

## Gara và cửa hàng theo bố cục tham khảo (14/12/2026)

Gara có vùng an toàn cho tiêu đề/nút đóng, năm bộ lọc (Thuê chỉ lọc tank thuê
và trải nghiệm đang có), tank xuất chiến ở đầu danh sách, đủ bốn ô phẩm chất
skin và bảng tám chỉ số theo loại sát thương thực của tank. Số liệu lấy từ
catalog hiện tại; không tự thêm chỉ số cộng. Khung game dùng `overflow: clip`
để hiệu ứng hoặc chuyển focus khi phân trang không cuộn lệch toàn bộ panel.

Shop mở ở Đề cử. Nhóm Đề cử/Vật phẩm/Nguyên liệu/Trợ thủ có sáu vị trí mỗi
trang; Tank/Skin/Thời trang/Trang trí giữ ba thẻ lớn. Thẻ nhỏ dùng lại viền
gốc với ảnh, mô tả, biểu tượng tiền và nút mua; ảnh thời trang thu đúng tỷ lệ
trong vùng riêng, không che giá hoặc nút. Số lượng, giá, quyền sở hữu và luồng
xác nhận giao dịch vẫn dùng dữ liệu/kiểm tra máy chủ hiện có.

```bash
node --test tests/garage_shop_layout.mjs tests/lobby_hud_layout.mjs
```

Trang xem thử có thêm Gara tank/Cửa hàng, dùng catalog shop gốc làm dữ liệu QA
cục bộ. Không gửi lệnh mua hay thay đổi nhân vật lên máy chủ thật.

## Tạo phòng và phòng chờ PvP (14/12/2026)

Hộp tạo đội dùng bố cục hai cột, nút chế độ lớn, bản đồ ở trên và mô tả bên
phải. Tùy chỉnh bot có vùng cuộn riêng, giữ đủ số lượng, AI từng phe, cấp,
quân hàm, Guild và ngọc. Chuyển luyện tập rồi quay lại sẽ khôi phục số bot
đã chọn. Tên phòng được máy chủ đặt theo bản đồ; hai lựa chọn hiện có là
đấu tự do và luyện tập. Chưa bổ sung ghép ngẫu nhiên hay mật khẩu phòng.

Phòng chờ giữ mười ô tank theo hai hàng năm ô, khung bản đồ, danh sách online
và các lệnh phòng thật. Cấu hình AI chuyển vào nút mở rộng trên đầu phòng;
hủy sẵn sàng nằm cạnh đổi phe. Chat có vùng lịch sử đầy đủ và ô nhập ở thanh
dưới, không chồng lên menu. Hộp tạo đội khóa menu bên dưới và giữ focus bàn
phím trong hộp; focus không cuộn lệch sân khấu.

Trang xem thử thêm Tạo phòng/Phòng chờ PvP với dữ liệu cục bộ. Kiểm tra tại
1280×800, 1366×768, 1000×600, 844×390, 508×848 và 390×844; cùng các thao tác
chuyển chế độ, gửi cấu hình, sẵn sàng/hủy và đổi AI bot. Chưa thay thế kiểm
thử một trận PvP nhiều người đầy đủ.

## Ghép ngẫu nhiên và mật khẩu phòng (14/12/2026)

Chế độ Ngẫu nhiên tạo đội 1–5 người cùng phe. Chủ đội bấm Vào game khi mọi
thành viên sẵn sàng để ghép một đội khác có cùng số người; có thể hủy tìm.
Máy chủ ghép hai đội dưới cùng khóa quản lý thành viên, chọn ngẫu nhiên một
trong mười bản đồ PK đã hỗ trợ rồi chuyển cả hai đội vào bước chọn tank chung.
Không dùng hàng chờ rank, không thay người bằng bot và không cộng/trừ điểm rank.
Nếu chưa có đội phù hợp, phòng tiếp tục chờ đến khi chủ đội hủy hoặc thành viên
rời phòng/mất kết nối. Thay đổi đội hình sẽ hủy lượt tìm hiện tại.

Mật khẩu áp dụng lúc tạo phòng tự do/ngẫu nhiên, gia nhập bằng danh sách hoặc
mã, và chấp nhận lời mời. Chủ phòng có thể đặt/đổi/bỏ mật khẩu ở phòng chờ.
Mật khẩu có 1–16 ký tự không có khoảng trắng; để trống khi sửa sẽ mở khóa phòng.
Máy chủ giữ bản băm PBKDF2 với salt ngẫu nhiên trong bộ nhớ; dữ liệu công khai
chỉ có cờ khóa, không chứa mật khẩu hay hash. Năm lần nhập sai trong 30 giây sẽ
tạm chặn thử tiếp. Lối vào native cũ cũng kiểm tra mật khẩu; gia nhập nhanh bỏ
qua phòng khóa/đang ghép. Phòng luyện tập riêng vẫn dùng luồng hiện tại.

```bash
python -m unittest discover -s tests -q
node --test tests/random_room_protocol.mjs tests/garage_shop_layout.mjs tests/lobby_hud_layout.mjs
```

## Chọn tank và tải trận PvP (14/12/2026)

Màn chọn tank dùng hàng bản đồ/tinh thể/kỹ năng Guild/xuất chiến ở ngay trên
khung chat gốc. Lưới giữ năm cột, cuộn dọc, tìm tên và lọc vai trò; không còn
thanh cuộn ngang thừa. Hiển thị năm vị trí mỗi phe, phe mình ở trái, phe địch
dùng dấu hỏi theo bản tham khảo. Vị trí trống không tạo thêm người chơi.
Thẻ xem trước được giữ khi chỉ thay đổi trạng thái chốt tank, tránh khởi động
lại animation. Skin hiện tại là thông tin đọc, không thêm lệnh đổi skin.

Màn tải giữ bản đồ, chữ Vs và bố cục mười thẻ lục giác từ preload gốc. Có vùng
an toàn cho viền rank ở cửa sổ hẹp; trạng thái tải nằm trong khoảng giữa hai
phe. Phần trăm từng người chỉ lấy S1709, thiếu báo cáo hiển thị dấu chờ; tiến
độ tài nguyên máy mình dùng số đã tải/tổng thực. Không tự gán tiến độ cho bot
hay đối thủ và không kéo dài thời gian tải. Chat dùng mã trận chung sau khi
hai đội ngẫu nhiên được ghép, thay vì mã đội chờ cũ.

```bash
node --test tests/pvp_selection_loading.mjs tests/random_room_protocol.mjs tests/garage_shop_layout.mjs tests/lobby_hud_layout.mjs
```

Trang xem thử có Chọn tank và Tải trận PvP với mười nhân vật QA, gồm các giá trị
tải 0/30/67/100 và chưa báo. Có kiểm tra thao tác tìm/chọn/chốt tank, chat cục
bộ và biên/va chạm ở sáu kích thước từ 390×844 đến 1366×768.

## Thông báo đăng nhập trùng phiên (14/12/2026)

Khi nhân vật đã mở ở một phiên khác, GATE gửi thông báo native S1501 cho
yêu cầu C54 trước khi đóng kết nối. HTML5 giữ thông báo này, hiển thị yêu cầu
đóng phiên cũ thay vì thay bằng lỗi WebSocket 1011. Nếu thông báo đến trước
khi client đăng ký chờ S1008, lần chờ đó cũng thất bại ngay với đúng lý do.
Không chiếm phiên của người đang chơi và không làm yếu kiểm tra phiên/token.
Các lỗi kết nối khác vẫn giữ thông báo riêng, không bị gán nhầm thành trùng phiên.

```bash
node --test tests/login_session_errors.mjs
python -m unittest discover -s tests -q
```


## Giao diện kết quả PvP (14/12/2026)

Khung PvpBroadFrame 977×618 dùng tài nguyên gốc, bảng mười người ở góc trái
trên, chat Tổng/Room/Team/Guild ở dưới, phần thưởng và tank nổi bật ở bên phải.
Dòng người chơi giữ tên, tank, huy chương và K/D/A; Elo chỉ xuất hiện ở Rank.
Thưởng Bạc, EXP, vật phẩm và danh hiệu giữ nguyên dữ liệu quyết toán máy chủ.
Vật phẩm có hơn năm loại được phân trang; trường hợp không có thưởng giữ ô trống.
Animation tank nổi bật được thu vào vùng riêng để không che tên và huy chương.

Hộp kết quả đo kích thước logic của battle-stage, tránh thu nhỏ hai lần khi
cửa sổ hẹp. Chat ngừng polling khi đóng/trở về sảnh; không cập nhật nút đã tháo.
Nút Thoát/Về giữ luồng C613 và chờ máy chủ xác nhận, có khóa nhấn lặp và thử lại
khi lỗi. Luồng phần thưởng PvE và hoạt cảnh vinh danh được giữ nguyên.

```bash
node --test tests/pvp_result_layout.mjs tests/pvp_selection_loading.mjs tests/login_session_errors.mjs tests/random_room_protocol.mjs tests/garage_shop_layout.mjs tests/lobby_hud_layout.mjs
python -m unittest discover -s tests -q
```

Trang kiểm tra cục bộ có ba tình huống kết quả PvP, Rank, ít người/hòa/không vật
phẩm và sáu kích thước cửa sổ. Dữ liệu QA chỉ nằm trong tests, không đưa vào game.


## HUD và chat trong trận (14/12/2026)

HUD PvP có nút Chat [Enter], chọn Đội/Phòng, dùng API chat có xác thực giống
sảnh. Không gửi lệnh native chưa được hỗ trợ. Mã chat lấy phòng ghép chung;
quyền thành viên và phe do máy chủ kiểm tra. Gửi xong mới xóa nội dung, lỗi
hiện ngay dưới ô nhập và giữ bản nháp. Không gửi lặp khi đang chờ. Đổi trận,
đổi kênh, mất kết nối hoặc nhận kết quả sẽ hủy vòng đọc và bỏ phản hồi cũ.
Nội dung chat được dựng bằng textContent. Enter mở chat, Escape đóng; mở chat
nhả phím điều khiển tank. Nút chat cho phép thao tác bằng chuột.

Ở khung trận thấp, hai cột tank được thu đồng đều để đủ năm người mỗi phe và
không chồng bản đồ nhỏ; khung cao giữ khoảng cách native72px. Các phần máu,
kỹ năng, điểm số, mục tiêu và thời gian vẫn dùng trạng thái máy chủ hiện có.

```bash
node --test tests/battle_hud_chat.mjs tests/pvp_result_layout.mjs tests/pvp_selection_loading.mjs tests/login_session_errors.mjs tests/random_room_protocol.mjs tests/garage_shop_layout.mjs tests/lobby_hud_layout.mjs
```

Trang kiểm thử HUD có đủ mười tank, bản đồ nhỏ và chat API giả cục bộ; nhập
`loiqa` để kiểm tra giữ bản nháp khi lỗi. Dữ liệu này chỉ thuộc tests.


## Skin completion — 14 December 2026

Build `bb-skin-completion-20261214j` restores Mikasa **Xạ Thủ Bóng Đêm**
(10648 / item 2907813) and **Xe Bí Ngô II** (10701 / item 2905221).
The guarded M821 sidecar supplies original geometry, portrait, projectile,
skill/buff atlases, distance-indexed Mikasa rope (all 720 frames), and preload
closures. The native portrait wrapper changes only its viewing rectangle; the
source tag stream is byte-identical and contains no ActionScript tags.

Pumpkin10701 uses its own 327xxx base kit and original 9002/9003 components.
Its conflicting legacy skin-attribute row is **not** used to assign Fire Dance's
648xxx skills. Server changes only enable the two exact owned permanent items
and translate Mikasa presentation packets. Combat rows, balance and inventory
remain unchanged. No database migration is required.

Coverage: 91 tank manifests, 91 base appearances, 6 level appearances, 325 skin
appearances; 340 ready skin-item rows. Four legacy item rows for Lạc Long Quân
II/III and Nữ Thần Thời Gian II/III retain the existing level-token equipment
flow (level 4/5), rather than becoming ordinary cosmetic item unlocks.
Every referenced origin asset was SHA256 checked (5,733 existing files), and
all nine new local asset files were pinned and decoded. Existing hitbody
references use the previously verified native sound redirect.

Validation: 89 Node tests, 57 Python tests, isolated staging C207 equip/persist/
unequip for both skins, and browser preview of both portraits, bodies and
sample effects. Coverage is a resource/link audit for all tanks, not a claim
that every animation of every tank has been played against the reference.
Adobe Flash runtime parity has not been measured.


## Startup recovery — 14 December 2026

Build `bb-boot-recovery-20261214k` fixes a menu-first loading regression:
M821 menu geometry was inserted into the shared cached PvE catalog, changing
M821 battle guard preimages and rejecting `appearances/10648` on first scene
load. Menu geometry now uses a local copy while source hashes/guards stay intact.

Battle canvases are created on first scene preparation, so unavailable graphics
contexts cannot prevent the login/lobby from loading. Scene graphics errors
still use the normal scene-load rejection path. The dependency-free startup
watchdog exposes module/catalog failures and a reload button; successful UI
completion clears the splash only after chrome and navigation succeed.

Validation: 96 Node tests and 57 Python tests passed. A separate Node DOM runtime
exercise reached the actual app login with normal and unavailable canvas
contexts, and showed recovery controls for a failed UI catalog. Menu→battle,
concurrent menu/battle and repeat-menu ordering passed. These tests do not use
or control the user's browser, keyboard or mouse.

## Skill buff replay — 14 December 2026

Build `bb-skill-buff-20261214l` corrects the attached skill movie lifecycle.
When S1559 removes a buff and S1558 adds it again before the next rendered
frame, the previous template-keyed cache kept playing the released movie.
The renderer now reads the existing instance-aware presentation journal:
removing the final reference and adding another starts a fresh movie;
overlapping references and S1581 timer updates preserve ongoing playback.
This changes presentation only, without changing native packets or combat data.

Verified cases cover Iron Man's Tia Tan Ra (363301), Groot's Suc Manh Thien
Nhien (416401), and Kakashi's Loi Thiet Dao (330402). The shared correction
also applies to other attached buff movies. The 52 original SWF effects in
these three base kits match BangBang_Offline commit
`c1cf0f2bec9a35ee16066c47800703027d9b80e2` byte for byte; its three action
handlers and shared skin-effect module also match the current project.
The original TankLib CTank uses one reference-counted AutoCenterLoader per
buff template, released only when the final reference is removed.

Validation: 109 Node tests passed, including 13 replay regressions using the
actual combat reducer and BattleView draw method. A separate new headless
browser rendered all three original atlases and verified fresh source frame1
after remove/add, with no page errors. It did not attach to the user's browser.
This release uses source/runtime-contract comparison and replay fixtures;
it does not claim a fresh live reference match or full skill-by-skill pixel parity.


## Netzone lobby and private chat — 16 December 2026

Build `bb-reference-ui-20261216n` uses Netzone as the main lobby reference.
The imported public component catalog contains 20 components and 321 bitmap
references (311 unique images). Three self-contained native canvas movies
supply the winter platform, quest and wheel artwork. Files are served locally;
no reference login, account state, payment destination or analytics is included.
Sources: https://netzone.id.vn/ and its published HTML5 client/assets. CF4VN
(https://cf4vn.bar/play/) informs the compact FPS indicator in the battle HUD.

The adapter connects native lobby buttons to this project's existing garage,
shop, inventory, PvP/PvE, guild, events and social controllers. It retains actual
account currencies/tanks. Scaling and chat input width follow the available
viewport; animated background art pauses behind dialogs and in hidden tabs.
Bonfire, mysterious store, payment and item conversion are marked unavailable until
matching server rules exist. This release does not claim complete parity of
these events, every menu or every tank skill with either reference.

Private chat supports a friend/recent-recipient picker, reply selection and
unread indicators. The authenticated server chooses sender identity and stores
messages under participant pair/inbox keys; other accounts cannot read the
conversation. Like existing chat, history is in memory (100 per scope, latest
50 per response) and clears on worker restart. No database migration is needed.
Channel changes, hidden lobbies and account changes invalidate stale requests;
POST acknowledgements do not advance the GET cursor. Text uses DOM textContent.
Quick phrases prefill the input and require the normal send action.

The battle FPS counter measures completed renders over a recent one-second
window, resetting on scene changes or long gaps. Combat rules and resources
are unchanged. Validation: 121 Node tests, 63 Python tests; headless browser
checks cover five lobby viewport sizes plus navigation, private chat rendering
and HUD layout. Staging HTTP checks exercise authenticated private-chat access.
All browser checks use separate headless sessions, without controlling the
user's browser, mouse or keyboard.


## Netzone garage and shop — 16 December 2026

Build `bb-netzone-garage-shop-20261216o` follows the currently opened Netzone
garage and shop tabs, checked in a separate authenticated headless browser.
The garage retains native hexagonal cells, animated selection, skill tooltips,
upgrade/skin/halo windows and the source information panel. Garage and shop
now magnify to 1.125 on large windows, matching the reference menu scale, and
shrink uniformly on small windows. Added name/ID search (with Vietnamese
accent folding), original/level sorting and a result/page count. Selection and
search do not change the equipped tank.

Shop tank/skin cards now use the existing native animated portraits and the
three source skill icons. Compact item cards use the published Netzone
254x194 bitmap at the native 250x190 cell geometry, with the original small
buy button. Three public bitmap imports are hash recorded in m825_shop_art.js.
References: https://netzone.id.vn/ and its published HTML5 client/UI catalog.
Supplemental convenience controls include visible search, permanent ownership
labels and a larger tank/skin preview with basic level-1 stats and skill tips.

The enlarged preview performs no purchase or equip request. Its transaction
button opens the existing server quote/confirmation flow. The Xu Khoa filter
now uses the actual selected gift-currency payment key for its displayed price
and the initial transaction selection. Prices, offers, rewards and payment
protocol remain the existing server catalog; no backend changes are included.
Temporary portraits/tooltips are disposed on rerender, section and account
changes, and closing the shop. No complete parity of shop stock, promotions
or all game systems with either reference is claimed.

Validation: 128 Node tests; ten menu/viewport browser cases, all shop tab routes,
search/sort, owned badges, skill tooltips, enlarged preview and opening/cancelling
the transaction dialog. Preview/navigation checks sent no mutation requests.
Production publication is verified against the release file hashes, with an
isolated authenticated staging login and menu check before release.


## Netzone PvP room presentation — 16 December 2026

Build `bb-netzone-pvp-20261216p` uses the published Netzone PvpCreateRoomFrame
and RoomPlayerFrame catalog/art. The reference was rechecked in separate locked
free and random rooms; those temporary rooms were left without starting a match.
The create dialog keeps the native mode buttons, input art and confirmation
button while retaining this project's practice/bot options and 1–16 character
password support. Room names remain generated by the current server.

Random teams use the authored 158x318 card with the character head, tank level,
actual equipped portrait/ornament, captain/member marker and readiness/ping.
Free rooms retain ten native compact seats plus the existing bot/team actions.
Both room/hall screens scale up to 1.125 and shrink uniformly in small windows.
Added ready counts, a start-condition hint and copying the public room code.
The host's start button acknowledges its ready state before the normal start
or queue command, checking account/room/phase again after the acknowledgement.
Unready/disconnected peers and missing free-room teams continue to block start.

Flow-chat requests are scoped to channel/account/room generations, with one
poll in flight and message ID deduplication. A POST acknowledgement cannot skip
unread GET messages; late replies cannot repaint a different channel or session.
Reference: https://netzone.id.vn/ and its published HTML5 UI assets. This is
presentation plus client sequencing; server prices, room/password rules and
combat are unchanged. The current server still chooses a free-room map at
creation, so this does not claim an in-room map mutation or complete reference
feature parity. Convenience additions fit the accepted CF4VN secondary direction;
no new CF4VN assets are imported in this release.

Validation: 134 Node tests including original bitmap hashes, host readiness and
stale-session guards; 15 browser viewport cases for create/free/random plus
password, bot/practice selection, start/queue/cancel and readiness controls.
The real application boot reaches login without page errors. Staging checks
exercise multiple isolated accounts before publication. All browsers are new
headless sessions and never control the user's browser, keyboard or mouse.


## Netzone tank selection and PvP loading — 16 December 2026

Build `bb-netzone-prebattle-20261216q` aligns the 296px tank grid, lower map,
Guild/crystal controls, confirm button and compact 79px chat with Netzone's
published SelectTankFrameNew layout. Imported original unknown-opponent and
purple/orange tile artwork retain hashes in m827_art.js. Existing equipped skin
rules choose the frame; no skin ownership or skill mechanics are changed.
Search folds Vietnamese accents and class filters include native subclasses.
Arrow/Home/End keys move focus through the virtual grid without selecting or
confirming a tank. Selection/confirmation still use normal server acknowledgements.
The selection roster now resolves tankLevel instead of character level, fixing
empty heads when a level-36 character owns a lower-level tank.

PvP loading uses the original self-contained battle-clock canvas movie,
sandboxed locally with no external dependency. Its source animation frame follows
elapsed seconds, independently of loading percentage. It pauses when the loader
or document is hidden. Player bars and the ready-player count use native S1709
progress; local verified asset counts stay in their separate global bar. Missing
peer progress remains unknown, even when all local resources have loaded.
Loading chat defaults to the player's team and can switch to the whole room.
Drafts clear only after successful acknowledgement, duplicate sends are blocked,
and stale scene/account replies cannot repaint a later session. Failed sends
retain the draft and show a recoverable error.

References: https://netzone.id.vn/ and its published client/UI catalog and
https://netzone.id.vn/menu-movies/battle-clock/. A newly created locked reference
room with only the supplied account could not start the match; no other players
were invited. Selection/loading comparison therefore uses the published native
layout/runtime and local fixture renders, plus real two-account staging tests.
No fresh live CF4VN selection/loading comparison or complete parity is claimed;
keyboard/search/readiness convenience follows the accepted secondary direction.

Validation: 142 Node tests, ten selection/loading viewport browser cases,
search/keyboard/lock controls, unknown progress and original asset hashes. Actual
application boot and staging selection/loading are checked before publication.
Real browser entry also exposed an existing BattleChat timer receiver error:
stored native Window timer functions were called with the chat instance as this.
Default timer wrappers now preserve the Window receiver, with a regression test.
No backend or combat rules change. Browser checks use new isolated headless
sessions without controlling the user's browser, mouse or keyboard.


## Netzone PvP settlement — 16 December 2026

Build `bb-netzone-result-20261216r` uses the published original
ResultPvpBroadFrame, ResultPvpAllPlayerRender, ResultPvpBriefFrame,
ResultTankShowFrame, ColorProgressFrame and HonnorItem descriptors. The local
catalog records source URLs and hashes for 71 bitmap bindings. The two teams
retain their separate native bands; lists exceeding five players scroll within
their own band. A draw never displays a fabricated winner stamp. Server-selected
team MVP badges are distinct from the overall KDA award used by the honor movie.

The featured tank preserves accepted scene appearance (including an explicitly
unequipped halo) for the matching account and tank. Its original animated
portrait fits below the tank name. Reward quantities, XP, rating changes and
honors come from native settlement data. Five original reward boxes support
bounded paging when the server awards more than five items. No rewards or
balances are calculated or applied optimistically by this presentation.

A fresh isolated CF4VN session reached its real PvP settlement. Its readable
reward-source labels and prominent player row inform the additional reward bar
labels, full breakdown tooltips and self highlight. Netzone remains the primary
layout and asset reference; source descriptors supply its settlement comparison.
Native victory/defeat and honor timelines remain unchanged, including PvE.
The full native input skin replaces the cramped result chat input. Room/team
chat continues through the authenticated local API with existing stale-session,
acknowledgement and draft preservation guards.

Both exit controls use the existing server-confirmed C613 path back to the lobby.
This server closes the match room at settlement exit; a return-to-room action or
returned-player counter is not fabricated. Existing unsupported buy/report/friend
controls are hidden. Back/exit cannot submit a duplicate request and remain
retryable after a real error. Responsive scaling follows Netzone's 1.125 maximum
and scales only once within the battle stage.

Validation covers the Node suite, original asset hashes, combat appearance,
authoritative medals, reward paging and twenty browser cases (win, loss, draw,
rank across five viewports), plus two isolated staging accounts completing the
native match and returning after settlement. All browser work uses fresh
headless sessions without controlling the user's desktop or live game session.


## Netzone in-battle HUD and welfare connections — 16 December 2026

Build `bb-netzone-battle-20261216s` adds the original GamePlayerScoreFrame
and the in-battle native chat skin from Netzone. A fresh isolated reference
session reached the real battle and G score panel. The 500x420 score frame uses
accepted local S1561 stats, groups own/enemy teams, retains local total-kill
units, shows missing stats as unknown and displays battle LV only on base maps.
Hold the native remappable G action, or toggle the accessible score button.
Releasing the held key, Escape, blur, opening chat/settings, a scene change,
reconnect or settlement closes the panel. Native key collisions are rejected.

The original skill/HP/MP/score/minimap art and camera/input transforms remain.
Chat uses the original 456x43 Netzone input at the native bottom anchor, so it
no longer covers team portraits. Enter opens it; IME composition cannot submit.
Source animation, actual HP/MP, cooldown, buff and network state stay authoritative.
Cooldown numbers gain contrast/size, while existing actual FPS, readable vitals
and self-row contrast follow the accepted CF4VN direction. The objective bar
reserves the actual score-frame width before allocating FPS/objective/KDA space.

Native Z/X/C bindings and the three original signal buttons now send Tấn công,
Rút lui and Tập hợp through the authenticated team channel. They preserve the
selected text-chat channel; a room-chat selection never makes a team signal
public. Duplicate in-flight sends are blocked, malformed acknowledgements do
not clear a draft and late replies do not repaint a replaced scene/session.

The supported Đổi vật phẩm entrance is enabled and all three currency plus
buttons now open Tiếp tế rather than an unrelated quest page. Welfare pages
bind requests to the current account/generation, cancel disposed requests and
ignore late acknowledgements. Conversion receipts retain their existing retry
semantics. Currency labels consistently distinguish Xu Vàng from Xu Bạc.
No economy rules, reward tables, combat rules or database schema are changed.
Lửa trại, Cửa hàng thần bí and real-money payment remain unopened until their
rules and end-to-end implementation exist; unrelated rewards are not substituted.

Validation: Node tests for live stat projection, key remapping/collisions,
header geometry, private signals, native bitmap hashes and welfare session
isolation; browser viewport/chat/score tests; real isolated staging PvP and
welfare transactions. Full-game parity is tracked separately in
`docs/FEATURE_PARITY_20261216.md`; existing modules are not evidence of complete
live reference parity. Browser work uses new headless sessions and never
controls the user's desktop or their production account.
