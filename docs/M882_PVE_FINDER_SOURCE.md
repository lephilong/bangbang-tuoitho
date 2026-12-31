# M882 — StationFrame, phòng PvE thật và caption Guild

## Nguồn UI và phạm vi

Dùng bundle công khai Dark đã lưu, SHA-256
`6a4c369708bb6d6800e467e112f6c98ab834a85ae584d3e7dfc9a0faa859681b`.
Đây là nguồn của đợt audit trước; M882 không đăng nhập/ghi vào tài khoản Dark.
Offset dưới đây tính theo ký tự UTF-8 đã giải mã, không phải byte.

- `mountFinder(e)` tại1954360–1956266, SHA-256 slice
  `c4e48b8224fd4ad074577c9a8e6033796a06d6e30d4c21f7ad95d2b9dea5ec9b`.
- Vùng bắt đầu `paintFinder()` đến method `openSweep()` tại1956266–1965104,
  SHA-256 `3c771e2261e0416bd7e039e2ddc6ea600cdf08a6ca607aece2c4d57b5e926d45`.
  Vùng này gồm các helper tiếp theo; không khẳng định đây là một method đơn.
- JSON descriptor gốc đã lưu SHA-256
  `8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`.
- `mxml.instance.StationFrame`1018×618, tree SHA-256
  `ff583f7b7c35f247f6a2984d621006ebcb3009db777d24f4495605d8eefd3b7e`.
- `mxml.gameroom.PveRoomListSmallItem`471×28, tree SHA-256
  `09426ccb55f5d2d6bc84cca4a376debe087aecfee19e99ddde09ba2a5ad4ef63`.
  Source đang chạy đặt row height36; adapter giữ list8 hàng tại26/77/483/288,
  nút trang223/266,y367, nhanh546/433/198/48, tạo515/493 và tìm650/493.

Descriptor/tree/state được sao chép, không vẽ lại frame, nút hay icon.
Dùng M824NativeUI và khung FindRoomFrame gốc đã có. Chữ mã phòng6 số được
thu nhỏ trong ô gốc36px để phù hợp mã phòng local, không cắt mã.
Menu gốc dùng chung được dock vào khung, không có menu thứ hai ngoài cửa sổ.
Nút đóng lấy PNG gốc đang dùng. Caption HTML dư trên nút Guild bị bỏ vì
bitmap `button_ico_joinlegion_t` đã chứa chữ.

### Giới hạn bitmap phải giữ rõ

35 PNG mới được chép nguyên byte, không chỉnh ảnh; dùng lại URL cũ khi SHA
khớp thư viện đã phục vụ. Xem [M882_FINDER_ART.json](M882_FINDER_ART.json).
26 binding bitmap dùng PNG Flash gốc tại thư viện người dùng cung cấp nhưng
**chưa khớp byte với SHA bitmap của descriptor Dark đang lưu**. Catalog giữ
`darkDescriptorSha256`, SHA file thực và `sourceVariant`; không gọi các ảnh
này là đã khớp chính xác revision Dark. Không lấy ảnh gần giống tự vẽ, không
đổi màu/cắt ghép/chuẩn hóa lại PNG để giả hash. Các nhánh state không dùng còn
thiếu ảnh được ghi trong catalog, không phát URL từ xa làm fallback.
Không tải nhạc, không giải mã protected package hoặc dò lỗ hổng bảo vệ asset.

## Hợp đồng local có chủ đích

Client Dark dùng native roomType4 và có đường xem trận/chương/độ khó riêng.
PvE tổ đội của dự án là **map201, roomType3, hai người, sáu mạng chung**.
M882 không cast type3 thành type4 và không gửi join/watch gốc sang một API khác.
Nó ghép UI gốc lên hợp đồng rooms-v1 được xác minh riêng:

- `directory(kind,offset,limit)` chỉ cho session GATE còn đúng generation;
  kind free hoặc team_pve, offset0..1.000.000, limit1..50; trả tổng và trang.
- Mỗi hàng chỉ gồm code/id/kind/name/map/type/mode/số người/số chỗ/khóa/
  revision/joinable. Không có password/access record/roster/private state.
- Chỉ quảng bá phòng chờ public, chủ phòng còn online; loại rank, Guild War,
  giải đấu/sự kiện, phòng random_match nội bộ và phòng đã bắt đầu.
- Join từ finder gửi expected kind team_pve. Máy chủ kiểm tra lại loại phòng,
  phase, số chỗ và mật khẩu, kể cả khi hàng phòng cũ. Không dựa vào flag UI để
  cấp quyền. Mật khẩu string1–16 và rate-limit/hash đang có được giữ nguyên.
- Vào nhanh đọc danh sách mới, duyệt trang tiếp theo nếu cần; chỉ vào phòng
  còn chỗ không khóa, hoặc tạo khi đã đọc hết. Không tạo sau khi đọc/join lỗi.
- Poll chỉ đọc5 giây, có gộp request trùng. Không bật play.busy khi poll,
  không đưa cả directory vào mọi bản tin heartbeat. Dọn timer/observer/modal/
  password/CSS link khi rời; callback cũ kiểm account/generation/phase.

`GET /api/team-pve/status` chỉ lấy chủ tài khoản từ cookie/session. Query
accountId/profileId không chọn được người khác. Dữ liệu đọc từ team_pve_runs:
used/remaining/clears, phần thưởng thắng kế tiếp, quà đang chờ phát và giờ reset
00:00 Việt Nam. Không tạo action nhận quà mới, không tự cộng số dư/quyền vào.
Ba mức thưởng và giới hạn3 lượt là cấu hình local đã có trong team_pve.py;
không gọi đây là luật backend Dark đã phục hồi. Khi hết lượt, UI khóa vào trận
và bỏ preview thưởng kế tiếp; quyền cuối cùng vẫn do server reserve/settle.

Bảng thưởng dùng StageAwardItemFrame gốc. Điểm trợ thủ và hạng lấy snapshot
PvE hiện tại; bỏ demo1234/SSS. Counter không đè nhãn quà. Mở Kho rồi quay lại
finder giữ stage1018×618; marker chương đã ẩn không tiếp tục chạy RAF.
Hard/sweep/watch của Dark chưa có hợp đồng tương đương cho chế độ local này;
không mở nút giả hoặc nhận là đã hỗ trợ.
