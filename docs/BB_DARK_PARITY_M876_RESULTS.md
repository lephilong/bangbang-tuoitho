# M876 — kho diện mạo và timeline Kim Cương gốc

Build đã triển khai: `bb-dark-inventory-diamond-m876-20261230`, nền Git/live
M875 `276ea4d`, runtime chốt tại `a3fbf70`.

## Kho thời trang và phông nền

Đối chiếu hàm `v5` trong client Dark đã lưu (tương ứng local
`renderCosmeticInventory`),
SHA-256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`,
offset ký tự đã decode 916842, byte 916902. Không lấy descriptor AS3 chưa được
mount làm chuẩn.

- Bỏ nút xanh “Sử dụng” tự thêm dưới vật phẩm vĩnh viễn. Giữ nguyên nút ảnh
  gốc ở x14/y45, 180×240, scale 0,8 và thao tác bàn phím/aria. Không bỏ khả năng
  trang bị: nút ảnh tiếp tục dùng cùng điều kiện, slot và ngữ cảnh giao dịch.
- Thêm tooltip đầy đủ tên trên card theo source.
- Dòng thuộc tính trở về cỡ 11px và màu `#ffb795`, giữ tọa độ 0/237/166/24.
  Trước sửa là 12px và `#ffbc86`.
- Đã đối chiếu và giữ các nhánh trống, nút sang Shop, thời hạn và phí duy trì;
  không mở luật gia hạn chưa xác minh hoặc tự thêm điều khiển.

Baseline browser có thể báo đỏ: 12 nút xanh thừa được ghi nhận trên sáu trường
hợp viewport/category. Dữ liệu thử chỉ nằm trong snapshot bộ nhớ trang; không
trang bị hoặc cấp vật phẩm trên máy chủ.

## Kim Cương: Flash nguồn thay cho ảnh tĩnh khi chọn

Ảnh PNG strip Dark loại 5 vẫn chưa khôi phục. Tuy nhiên đã xác minh được SWF gốc
`section_icon_diamon.swf`, SHA-256
`2c9b4a49584e79937a515607500c046a63a6ecb1b48479211d26017d2a7ea2ae`, đúng
`sourceSha256` trong manifest rank Dark: stage gốc 200×200, 40 frame ở 24 fps,
tám sprite lồng, không có tag script hoặc âm thanh.

M84 flow catalog đã có nativeMovie tương ứng. Đã lấy lại đúng tệp từ thư viện
đang triển khai của dự án và đưa vào GitHub: 256.668 byte, SHA-256
`c5a9d84a8fa29b958a466c753caa2af33904e2ffbf62c6cefe0a6dbb92082bb6`.
Chỉ RECT xem được mở để giữ phần sáng tràn; tag stream hiển thị và đồng hồ
không đổi. SHA tag stream của nguồn và tệp phát đều là
`b06947d0e505d44edda34974142a0b94819557318b7182456a90799247d94f21`.

Đây là timeline Flash gốc, không phải ảnh strip Dark đã tìm lại hay bằng chứng
pixel giống PNG. Phát qua bộ native hiện có, giữ hình học icon và chỉ dành cho
hàng Kim Cương đang chọn; các hàng Kim Cương khác giữ ảnh tĩnh. Giới hạn này
tránh mở nhiều player bổ sung. Bảy strip Dark M875 tiếp tục dùng đường PNG cũ.
Bộ quản lý hiện có xử lý cài đặt hiệu ứng, giảm chuyển động và dọn player khi
chuyển lựa chọn/rời màn hình. Kiểm tra hành vi thực được ghi ở mục QA.

## Năm tài nguyên và các giới hạn còn lại

Xem [bằng chứng nguồn M876](DARK_M876_FIVE_GAPS_SOURCE_CHECK.md). Bề mặt web
công khai Dark hiện chỉ lộ portal; `/play` chuyển về trang chủ, không lộ index
mới. Không thử lại đăng nhập đã bị từ chối hoặc tải bundle tổng.

- Ba icon nhỏ 2900009 Trăng Sáng, 2900012 Bài Ca Noel, 2900013 Chúc Mừng Năm
  Mới: ánh xạ ID/path gốc đã xác minh nhưng chưa lấy được bytes PNG. Không dùng
  ảnh xem trước hoặc ảnh cùng tên ở namespace khác thay thế.
- Strip Kim Cương Dark chưa có bytes đúng hash. Timeline Flash chọn ở trên là
  phương án nguồn gốc riêng, không đóng phần thiếu PNG/pixel parity.
- Huy hiệu `super/SVIP6.png` lớn vẫn chưa có nguồn; huy hiệu SV6 nhỏ là tài
  nguyên khác. Giữ hành vi bỏ qua ảnh lớn thiếu của helper nguồn.
- Chưa có handler active Dark đủ bằng chứng cho hộp mở vật phẩm/đối soát giao
  dịch của API local. Giữ luồng prepare → xác nhận mới → apply/reconcile hiện
  có; không ghép vào hộp mua không cùng hợp đồng hoặc bịa giao diện gốc.
- Chưa kiểm tra toàn bộ PvP/PvE/Guild, luật sự kiện và mọi màn hình trong đợt
  này. Các phần chưa xác minh ở M872–M875 vẫn có hiệu lực.

## QA và phát hành

- Full JavaScript 343 đạt; staging riêng 50 test đạt. Đợt này không sửa backend.
- Kho: baseline đỏ bắt được 12 nút thừa; bản sửa đạt cả hai ngăn 4/7 ở ba cỡ
  cửa sổ, gồm vĩnh viễn đang/chưa dùng, có hạn, hết hạn, trống. Chuột và Enter
  gọi đúng callback UI giả lập; `client.useCosmetic` thật vẫn 0.
- Kim Cương: ba cỡ cửa sổ đạt trạng thái phát native, đúng SHA/bytes và chỉ một
  player Kim Cương. Hai ảnh crop có pixel RGBA khác nhau; giảm chuyển động trả
  về ảnh tĩnh, đổi lựa chọn/rời màn hình dọn player. Không page error hoặc lệnh
  game/kinh tế bị chặn. Chi tiết tại [QA](QA_M876_DIAMOND.md) và
  [QA kho](QA_M876_COSMETIC_INVENTORY.md).

Đã push GitHub/master và cập nhật ba tệp frontend trên website lúc 08:01 UTC
ngày 30/12/2026 sau guard không còn kết nối game/checkpoint mới. SWF gốc đã có
trong thư viện đang triển khai nay được đưa thêm vào GitHub; gói cập nhật chỉ
đọc và xác minh hash của phụ thuộc này, không ghi qua thư mục tài nguyên dùng
chung của staging. Hai test Python chỉ dùng ở staging, không đưa vào production.
Không restart backend: PID32198 và cloudflared4392 giữ nguyên.

Backup code/SQLite:
`/srv/bb-html5/backups/before-team-m876-release-20261230080123Z`.
Origin/domain khớp 4/4 hash (gồm SWF phụ thuộc đã có), ba gzip đúng nội dung,
health200, hai dịch vụ RUNNING và log mới không có ERROR/Traceback.

Browser public xác nhận đúng build với `local_ui:false` cho cả kho và Kim Cương
ở ba kích thước 1280×800, 1024×768, 800×600. UI/catalog/ảnh/SWF đều từ website;
fixture kho/rank chỉ nằm trong bộ nhớ trang. Chuột/Enter gọi callback UI giả lập,
`client.useCosmetic` thật0. Kim Cương có đúng một player, ảnh crop đổi209 pixel
RGBA, giảm chuyển động và dọn player đạt. Không page error hoặc lệnh game/kinh
tế bị chặn. Tài khoản QA đăng ký mới, không thay tài khoản hay phiên trình duyệt
của người dùng.

Ảnh/JSON public nằm ở `E:/ToolLo/KiemTien/reports/bangbang-team/m876/` trong
`inventory-public` và `diamond-public`. Bộ sáu PNG trước/sau giữ nguyên bytes
ở workspace điều phối: `reports/m876-deploy-review/REVIEW.html`.
