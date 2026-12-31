# M882 — đã lên GitHub và website

Runtime **fb474218030a1ab99ed84cd38bd9b1a068d687f1**, build **bb-dark-team-finder-m882-20261231** đã được triển khai lên
https://bangbang.goltong.io.vn/html5/ . GitHub `origin/master` chứa cùng runtime.
Đợt này bổ sung tìm đội PvE thật và sửa caption Guild; các miền còn lại có
nghiệm thu hồi quy, không khẳng định toàn bộ game đã giống backend Dark.

## Thay đổi người chơi thấy được

- PvE → PvE tổ đội mở StationFrame gốc: danh sách phòng thật, phân trang,
  khóa/phòng đầy, tạo, tìm mã và vào nhanh. Mật khẩu/kind/số chỗ được kiểm tra
  lại trên server; không có phòng giả hoặc cast type3 thành type4.
- Counter còn lượt, số thắng, preview thưởng thắng tiếp theo và thông tin
  quà đang chờ phát đọc theo chủ session, reset00:00 Việt Nam. Giữ luật local
  map201/hai người/sáu mạng/ba lượt và bảng thưởng cũ, không thêm grant mới.
- Khung/thanh menu đúng viewport; trở lại từ Kho giữ stage1018×618; nhãn quà
  không đè counter; marker chương đã ẩn không tiếp tục RAF.
- Guild bỏ caption HTML dư ở Vào nhanh, giữ chữ trong bitmap gốc và guard
  tham gia hiện có. Không đổi quỹ, quyền hoặc luật Guild.
- UI dùng descriptor/art gốc;35 PNG chép nguyên byte.26 binding là revision
  Flash gốc chưa khớp SHA bitmap descriptor Dark, đã đánh dấu cụ thể.

## Kiểm tra đã hoàn thành

| Phạm vi | Kết quả |
|---|---|
| JavaScript |369/369 đạt;8 bài tập trung M882 |
| Python Windows |283 bài,282 đạt+1skip backend checkpoint tùy chọn |
| Python Linux staging |283/283 đạt, C++ checkpoint hoạt động |
| Trình duyệt staging | Hai tài khoản thấy phòng thật, sai mật khẩu bị từ chối, đổi mật khẩu rồi vào cùng phòng; sẵn sàng/chọn/xác nhận tank và cùng vào scene map201. Đã thử tank cơ bản và tank đầu tiên trong kho QA |
| Website công khai |15 ảnh ở3 kích thước1280×800/1024×768/800×600: PvP/PvE/Guild/shop/events;0page error,0ảnh hỏng,0ghi giao dịch ngoài ý muốn |
| Hành vi UI | mã PvP sai không gửi join; Kho→finder khôi phục stage; preview shop mở/đóng dialog gốc;23 route sự kiện local còn; caption Guild không chồng; counter/quà không đè nhau; RAF bản đồ ẩn đã dừng |
| Hash origin/public |47/47 và44/44 khớp;37 dependency cũ khớp |
| URL thực do HTML/module/catalog chọn |145 URL × identity/gzip =290/290 đạt |
| Dịch vụ |health200; game/cloudflared RUNNING;0ERROR/Traceback mới trong khoảng log kiểm tra |

Trình duyệt dùng body UI đã phục vụ thật, không override module UI hoặc số dư.
App chỉ được thêm điểm quan sát để đọc controller; staging scene chặn audio.
Giao dịch/scene chỉ chạy staging loopback riêng với kiểm instance. Production
chỉ điều hướng, đọc dữ liệu, mở/đóng dialog; không mua/nhận quà/tạo trận thật.

Một lượt harness đầu timeout45giây ở loading. Sau khi chờ đúng phase loading
rồi await enterScene, cả tank cơ bản và tank đầu kho QA vào được. Không đổi
timeout game và không tuyên bố đã giải quyết mọi vấn đề ping hoặc tải production.

## Phát hành và phục hồi

- Baseline runtime của đợt trước ở `aa9c612`; runtime mới `fb474218030a1ab99ed84cd38bd9b1a068d687f1`.
-47 runtime file:3server +44frontend, trong đó35PNG mới; test chỉ staging.
- Backup **`/srv/bb-html5/backups/before-team-m882-release-20261231040458Z`**, gồm snapshot DB integrity-check và code cũ.
- Guard0native player và checkpoint gần đây đạt trước restart. Game PID10960;
  cloudflared4392 giữ nguyên, tại thời điểm nghiệm thu. Chỉ một restart game.
- Không đổi schema kinh tế, phần thưởng, progress hoặc số dư người chơi.
- Commit ghi nhận kết quả sau runtime chỉ có tài liệu, không restart thêm.

## Phần chưa xác minh

- Đây là adapter PvE local, chưa có hợp đồng tương đương Dark roomType4,
  nhiều map/ba người/hard/sweep/watch. Các nút chưa có consumer không được mở giả.
- Chưa có phép so10 người thật mới hoặc phép đo tuyến mạng production với Dark.
- Guild gift/mua lại, mọi giá/quota shop, odds/pool/reset/settlement sự kiện ẩn
  chưa được chứng minh. Không gọi23 route local là23 bản sao luật Dark.
- Lửa trại vẫn giữ mốc cá nhân cũ; thanh toán VIP, ba icon nhỏ, SVIP6 lớn,
  PNG strip Kim Cương, map130, wave/AI Santa và hiệu ứng chưa so giữ trạng thái
  chưa xác minh.26 bitmap finder khác revision đã ghi sourceVariant/hashes.

## Tài liệu và ảnh

- [Nguồn UI/hợp đồng](M882_PVE_FINDER_SOURCE.md), [PNG gốc và revision](M882_FINDER_ART.json), [phạm vi QA](M882_ACCEPTANCE_SCOPE.md).
- [Bằng chứng máy không chứa bí mật](M882_RELEASE_EVIDENCE.json).
- Ảnh nguyên bản: `C:\Users\Long Tong\Documents\Codex\2026-12-14\https-bangbang-goltong-io-vn-html5\reports\m882-deploy-review\REVIEW.html`; manifest kèmSHA-256.
- Máy: `E:/ToolLo/KiemTien/reports/bangbang-team/m882/routes-public-final/report.json`,
  `routes-stage-accepted/report.json`, `finder-stage-status-heavy/report.json`,
  `release/*verification.json` và log regression/deploy.
- Không có cookie, mật khẩu, khóa API hoặc dữ liệu kho/số dư tài khoản Dark
  trong repository, ảnh review hoặc seed. Không điều khiển desktop.
