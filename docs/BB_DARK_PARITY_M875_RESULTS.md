# M875 — Hiệu ứng và thông tin VIP trên BXH cá nhân

Build đã triển khai: `bb-dark-rank-fx-m875-20261230`; nền trước là `fece777` /
M874. Runtime được chốt tại `a9bc6bc`; bộ QA mở rộng tại `9f86d0f`.

## Dữ liệu và hành vi đã sửa

- API đấu rank bổ sung ba trường VIP công khai hiện tại của đúng người chơi,
  dùng cùng helper đã xác minh ở M874. Không lấy từ ảnh chụp rank cũ, tài khoản
  đang xem hoặc nhân vật mẫu. Bot và bản ghi mất chủ sở hữu không được kế thừa
  VIP. Điểm, thứ tự, bộ đếm, ví và vật phẩm không thay đổi; hàm truy vấn không ghi DB.
- Hàng người chơi và khung xem trước nối đúng huy hiệu nhỏ/lớn, màu tên theo
  VIP và đồng hồ server từ client Dark. Tài nguyên chưa có thì không tạo ảnh giả.
- Khôi phục hiệu ứng cấp theo sáu dải nguồn: 11–15, 16–20, 21–25, 26–30,
  31–35 và từ 36 trở lên. Dưới 11 không có lớp hiệu ứng này.
- Dùng ảnh strip gốc, đúng offset/kích thước, 14 frame ở 24fps, không dựng lại
  frame hoặc chạy thêm một player SWF cho mỗi hàng. Hàng co 0,5 theo CSS nguồn;
  khung xem trước giữ sân khấu 80×40. Huy chương rank dùng strip dọc nguồn khi có.
- Các strip đăng ký với bộ quản lý animation hiện có: dừng/tiếp tục theo cài đặt,
  giảm chuyển động, hiển thị và giao diện bị tháo. Hủy animation khi rời/rerender
  màn để tránh hoạt ảnh tiếp tục chạy ngầm. Không dùng thêm slot nativeMovie.

## Tài nguyên gốc đã khôi phục

Đường `/content/...` trả 404 trực tiếp chưa chứng minh thiếu tài nguyên: client
Dark dùng resolver `N()` qua index BBP1. Đã tra đúng khóa trong index đã lưu và
chỉ lấy hai JSON package riêng, rồi các package PNG đúng manifest; không lấy
bundle tổng, âm thanh hoặc vượt đăng nhập.

Kết quả là sáu strip cấp và bảy trong tám strip rank, 13 PNG giữ nguyên bytes,
tổng 29.588.451 byte. Sáu ảnh cấp chỉ khoảng 214KB; ảnh chỉ được nạp khi hiển thị,
không thêm toàn bộ 29MB vào bước preload game. Catalog JS không tạo thêm yêu cầu
JSON lúc khởi động. SHA-256, hình học sheet và nguồn SWF được lưu trong
`m875_rank_effects_catalog.js` và
[bằng chứng nguồn](DARK_ICON_AND_RANK_STRIP_SOURCE_M875.md).

Hai manifest nguồn được xác minh qua package riêng 2.997 và 3.963 byte. Tất cả
PNG được decode và kiểm tra hash/IHDR; sheet cấp nằm ngang, sheet rank nằm dọc.
Không chuyển đổi SWF hoặc dùng nativeMovie thay cho ảnh Dark đã lấy được.

## Kiểm tra

- Bốn test API mới đỏ trước sửa và đạt sau sửa: dữ liệu hiện tại đúng chủ,
  không ghi DB/đổi thứ hạng, bot riêng không kế thừa VIP, chủ đã mất/thiếu dữ liệu
  không dùng cache cũ và fallback legacy không dùng nhầm tài khoản đang xem.
- Full Python: 260 test, bỏ qua 1. Full JavaScript: 343 đạt. Node kiểm tra cả
  bytes 13 PNG, hình học sheet, khớp source SHA với catalog M83 thật, và các tình
  huống pause/resume/release/dispose của bộ quản lý. Builder CSS thật đạt.
- Staging riêng: 50 test đạt; test chỉ được đưa vào staging, không deploy vào
  production. Browser dùng fixture cache tạm, ảnh gốc và renderer thật ở ba cỡ
  1280×800, 1024×768, 800×600; không cấp VIP hoặc gửi lệnh game thật.
- Phạm vi browser và bằng chứng trước/sau tại
  [QA_M875_PLAYER_RANK_PARITY.md](QA_M875_PLAYER_RANK_PARITY.md).

## Phát hành

Đã đẩy source, 13 PNG gốc, test và tài liệu lên GitHub/master; triển khai 21 tệp
runtime lúc 07:19 UTC ngày 30/12/2026 sau guard không còn kết nối game và không
có checkpoint trận mới. Hai tệp test chỉ ở staging, không đưa vào production.
Backup code và SQLite trước cập nhật:
`/srv/bb-html5/backups/before-team-m875-release-20261230071920Z`.
Backend cần một lần restart vì sửa API; PID mới 32198, cloudflared giữ PID 4392.

Đã kiểm tra 21/21 hash ở origin, 20/20 tệp frontend qua domain và bảy gzip đúng
nội dung. HTML chỉ chuẩn hóa một dòng Cloudflare Insights đã xác định. Health
200, hai dịch vụ RUNNING và log sau cập nhật không có ERROR/Traceback.

Browser public đã xác nhận đúng build, `local_ui:false`, ở 1280×800, 1024×768,
800×600. UI/catalog/ảnh đều từ domain đang chạy; chỉ hàng VIP/rank được thay
bằng fixture tạm trong bộ nhớ sau khi đọc API thật. Các trạng thái VIP, strip cấp
và tám loại rank đều đạt (bảy strip động, loại 5 dùng ảnh tĩnh); không page error
hay lệnh game/kinh tế bị chặn. Ba hàng API thật trước fixture đều có đủ ba trường
VIP với giá trị 0. Không coi dữ liệu fixture là quyền VIP đã cấp trên server.

Ảnh và JSON public:
`E:/ToolLo/KiemTien/reports/bangbang-team/m875/player-rank-public/`.
Bộ review sáu PNG trước/sau giữ nguyên bytes:
`reports/m875-deploy-review/REVIEW.html` trong workspace điều phối.

## Còn thiếu hoặc chưa xác minh

- Ba PNG icon nhỏ Trăng Sáng (2900009), Bài Ca Noel (2900012), Chúc Mừng Năm
  Mới (2900013) vẫn chưa tìm được. Đã xác minh mới: garage catalog gốc được
  client tải qua N/BBP1 có các ánh xạ đúng ba ID này và byte-identical với catalog
  local, nhưng chưa có bytes PNG tương ứng. Không thay bằng ảnh xem trước.
- Strip rank 5 (Kim Cương) trả 404 ở đúng package nguồn; giữ icon tĩnh hiện có,
  không dựng một hoạt ảnh khác. Thử reference khác dừng khi ảnh đối chứng cũng
  không hợp lệ; không kết luận thiếu toàn cục từ một endpoint sai.
- Ảnh lớn `super/SVIP6.png` thiếu trong catalog/index đã kiểm tra; helper nguồn
  trả null nên bỏ qua ảnh đó. Huy hiệu SV6 nhỏ và VIP thường lớn có nguồn được
  kiểm tra. Không tuyên bố đã có đủ mọi ảnh SVIP lớn.
- Chưa đối chiếu được phiên Dark đăng nhập hiện tại; tiêu chuẩn là client/CSS
  đã lưu và package gốc công khai, đều có hash. Không thử lại mật khẩu bị từ chối.
- Không thay luật tính điểm/reset mùa, không xác minh mọi luồng PvP/PvE/Guild,
  mua/gia hạn VIP, toàn bộ sự kiện, API rank Tank/Pet/Lãng Mạn hoặc benchmark FPS
  trận 5v5 trong đợt này. Các giới hạn M872–M874 còn hiệu lực. Không coi toàn game
  đã hoàn thiện 100%.
