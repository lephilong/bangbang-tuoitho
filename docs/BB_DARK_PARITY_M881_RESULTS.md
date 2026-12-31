# M881 — Đã triển khai và nghiệm thu

Runtime **b1efcd6b30eadec9374ed8552a58ef0965919755**, build **bb-dark-account-panels-m881-20261231** đã được đẩy lên `origin/master` và website
https://bangbang.goltong.io.vn/html5/ . Báo cáo này mô tả phạm vi đã kiểm chứng của M881;
không khẳng định toàn bộ game hoặc toàn bộ luật backend Dark đã được phục hồi.

## Nội dung đã lên website

- Gara/skin: đếm các skin có itemId khác nhau, gộp stack trùng, loại ngoại hình mặc định/cấp tank; giữ UI và art gốc.
- VIP: huy hiệu theo hạn, điểm và đồng hồ server; cập nhật bản tin native ngay khi mở panel; xem trước cấp kế tiếp và đặc quyền theo source; MAX không còn quà/cấp sau. Nút nạp gốc hiển thị nhưng khóa.
- Báo danh: cột quà VIP lấy đúng bảng quà cấp hiện tại; non-VIP chỉ xem mẫu VIP1; lịch, disabledSkin, ô quà dùng descriptor/art gốc.
- Lửa trại: nền chín miếng, tiêu đề, khung phẩm chất, thanh cuộn và vị trí đổi quà gốc; bỏ các nút tự ghép ngoài frame. Nhiệm vụ tiếp tế local chuyển vào frame nhiệm vụ gốc.
- Kho: hộp quà báo danh/Lửa trại được hỗ trợ có menu Xài và Box1 gốc, một hộp mỗi giao dịch. Lưu operationId trước gửi; khi mất phản hồi và tải lại vẫn khôi phục cùng biên nhận, tránh trừ hoặc nhận trùng.
- Sáu PNG gốc được sao chép nguyên byte từ thư viện tài nguyên có sẵn; không vẽ thay UI. Nguồn/hashes: `M881_PACK_ORIGINAL_ART.json`.

## Nghiệm thu

| Phạm vi | Kết quả |
|---|---|
| Python trên Windows | 273 bài: 272 đạt, 1 bỏ qua backend checkpoint native tùy chọn |
| Python trên Linux staging, C++ checkpoint hoạt động | 273/273 đạt |
| JavaScript | 361/361 đạt |
| Website: báo danh, Lửa trại, thần bí, đổi quà | 12 ảnh ở 1280×800, 1024×768, 800×600; không tràn ngang, ảnh hỏng hoặc lỗi trang; kết nối ready, không busy/error khi chụp |
| Website: gara/skin | 3 kích thước; số sở hữu thật và fixture stack trùng/cùng phẩm chất đều đạt |
| Website: VIP | 3 kích thước, 4 fixture 0 điểm/hết hạn/cấp kế/MAX, các trang đặc quyền và đường phúc lợi đều đạt |
| Staging riêng: mở quà thật | Nhận quà bằng API báo danh bình thường; 3 kích thước Box1; mất ACK sau commit, tải lại khi hết stack, thử lại cùng operationId; một lần tiêu thụ và một lần phát thưởng |
| Hash runtime origin / public | 18/18 và 16/16 khớp |
| URL thực do HTML/importmap chọn, identity + gzip | 34/34 khớp |
| Tài nguyên phụ thuộc có sẵn / gzip origin | 37/37 và 10/10 khớp |
| Dịch vụ sau triển khai | health200; game/cloudflared RUNNING; 0 ERROR/Traceback mới trong khoảng log kiểm tra |

Các kiểm tra giao dịch thưởng chạy trên staging loopback riêng, không chạy trên tài khoản người dùng ở production.
Giao diện công khai dùng tài khoản QA riêng, không mua/nhận/đổi quà. App chỉ được thêm điểm quan sát để đọc controller;
không thay body của module UI công khai trong nghiệm thu cuối.

### Sửa bài kiểm thử trong bước chốt

Bài fixture gara ban đầu không ổn định: bản tin native ghi đè snapshot giả trong lúc chờ ảnh tải.
Probe ghi nhận revision giả 700018 bị thay bằng revision thật 17 và 333 item thật; cùng renderer cho kết quả đúng khi không có bản tin xen vào.
Chỉ bài fixture được tạm dừng `update()` rồi khôi phục; lượt kiểm tra dữ liệu thật vẫn dùng update gốc.
Không sửa runtime để che lỗi. Ba viewport sau sửa harness đều đạt. Báo danh bổ sung chờ trạng thái kết nối ổn định
trước khi chụp; không ẩn hay sửa banner bằng DOM. Bằng chứng ban đầu được giữ ngoài repo và không được tính là pass.

## Phát hành

- Runtime commit: `b1efcd6b30eadec9374ed8552a58ef0965919755`; baseline `0e8a2e1`.
- Gói triển khai: 18 runtime file, gồm 2 server + 16 frontend; không migration hoặc sửa số dư/quyền thưởng.
- Backup: `/srv/bb-html5/backups/before-team-m881-release-20261231024632Z`.
- Guard không có người chơi native và checkpoint gần đây đã đạt trước khi restart; một lần restart game.
- PID sau triển khai: game11578, cloudflared4392 giữ nguyên. Đây là thông tin tại thời điểm nghiệm thu.
- Commit ghi nhận kết quả sau runtime chỉ chứa docs/test harness; không cần restart website thêm lần nữa.

## Phần chưa xác minh và cấu hình riêng

- Source Dark mô tả Lửa trại theo tổng server/đặt lại hằng ngày. Dự án vẫn giữ luật mốc cá nhân tích lũy đã có để bảo toàn tiến độ; **chưa tương đương luật Dark**.
- Nhiệm vụ9907999 là adapter local: 10 trận xếp hạng/ngày Việt Nam → 10 Mảnh Củi3205526; gọi lại giao dịch cũ, không tạo đường phát thưởng mới.
- Allowlist hộp quà là consumer local đã kiểm tra, ghép lên UI dùng vật phẩm gốc. Chưa xác minh Dark cho mở chính các ID ấy qua bagActions.
- Chưa xác minh thanh toán/kích hoạt/gia hạn VIP, tỷ lệ rơi, pool thưởng và settlement ẩn phía backend Dark.
- Ba icon gốc nhỏ, huy hiệu SVIP6 lớn và PNG strip Kim Cương thật còn thiếu bằng chứng; không thay bằng ảnh tương tự.
- Các tổ hợp hiệu ứng kỹ năng chưa đối chiếu, map130 và luật wave/AI Santa gốc nằm ngoài phạm vi hoàn thành M881.
- Giữ các route sự kiện local đang hoạt động; không khóa chúng chỉ vì client Dark chỉ bật một số nút.

## Bằng chứng và bàn giao

- Bản tóm tắt không chứa bí mật: [M881_RELEASE_EVIDENCE.json](M881_RELEASE_EVIDENCE.json).
- Nguồn: [VIP](M881_VIP_NATIVE_PARITY.md), [báo danh/Lửa trại](M881_SIGNIN_BONFIRE_SOURCE.md), [hộp quà](QA_M881_FIXED_PACK_INVENTORY.md), [skin](DARK_GARAGE_SKIN_COUNT_M881.md).
- Ảnh review nguyên bản: `C:\Users\Long Tong\Documents\Codex\2026-12-14\https-bangbang-goltong-io-vn-html5\reports\m881-deploy-review\REVIEW.html`; manifest ảnh có SHA-256. Ảnh staging và fixture được ghi rõ, không phải ảnh tài khoản Dark thật.
- Báo cáo máy: `E:/ToolLo/KiemTien/reports/bangbang-team/m881/meta-public-idle/report.json`, `garage-public-accepted/garage-skin-public.json`, `vip-public-final/vip-native.json`, `inventory/real-stage-final5/report.json`.
- Không commit cookie, khóa API, mật khẩu, snapshot kho/tài khoản Dark hoặc số dư riêng tư. Không điều khiển chuột/bàn phím desktop.
