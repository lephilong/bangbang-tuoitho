# M882 — phạm vi nghiệm thu trước triển khai

Bản sửa tập trung vào tìm phòng PvE tổ đội dùng UI gốc, counter/phần thưởng
cá nhân và caption Guild; đây không phải tuyên bố hoàn tất mọi miền game.

- Hồi quy Python:283 bài, Windows282 đạt+1skip native tùy chọn;
  Linux staging283/283, C++ checkpoint hoạt động.
- JavaScript: suite đầy đủ cuối369/369; test M882 riêng8/8, gồm dừng RAF của
  marker chương khi mở finder.
- Máy chủ directory:6 bài về xác thực, biên, metadata, lock, full, kind,
  stale row, trang mới và rời/đã bắt đầu.
- Personal status:4 bài về đúng chủ, reset ngày, lượt đang giữ, thắng/thua,
  outbox, preview bậc kế và chỉ đọc/không grant.
- Hai tài khoản staging tạo phòng khóa, thấy hàng phòng thật type3, nhập sai
  bị từ chối, đổi mật khẩu rồi vào cùng phòng, sẵn sàng/chọn/xác nhận tank và
  cùng vào scene map201. Đã thử cả tank cơ bản và tank đầu tiên trong kho QA.
- Một lượt đầu hết thời gian chờ45 giây ở loading. Harness sau đó đợi đúng
  phase loading trước khi await enterScene; cả hai lựa chọn tank đều vào được.
  Không đổi timeout game và không gọi đây là bằng chứng đã sửa mọi vấn đề ping
  hay tối ưu xong thời gian tải trận production.
- Ba kích thước1280×800,1024×768,800×600: finder/FindRoom gốc, mã6 số không cắt,
  frame/toolbar trong viewport, ảnh tải đủ, không lỗi JavaScript.
-15 ảnh kiểm tra điều hướng PvP/PvE/Guild/shop/events; mở Kho rồi quay lại
  finder giữ đúng kích thước; shop mở/đóng dialog gốc không mua; code PvP sai
  bị chặn trước ghi;23 sự kiện vẫn còn trong danh sách local.
- Bước cuối kiểm status không đè reward label, caption Guild chỉ bitmap gốc,
  marker chương bị ẩn không tiếp tục RAF. Báo cáo accepted:
  E:/ToolLo/KiemTien/reports/bangbang-team/m882/routes-stage-accepted/report.json.
- Phép thử giao dịch/scene chỉ trên staging loopback có kiểm instance m882-stage.
  Không thử mua/nhận quà/nâng cấp trên production hoặc tài khoản Dark.

## Những phần giữ giới hạn

PvP chưa có phép so mới10 người thật/đường truyền với Dark. Guild chức năng
quyền/cống hiến/kỹ năng được hồi quy nhưng chưa xác minh quà/mua lại ở Dark.
Shop kiểm frame/preview, bộ server transaction hiện hành; chưa xác minh mọi
giá/offer/quota Dark. Sự kiện giữ23 route local; client Dark chỉ chứng minh
một số đường đang mở, không cung cấp đủ pool/odds/reset/settlement ẩn.
Lửa trại vẫn là mốc cá nhân local. Thanh toán VIP, ba icon, SVIP6 lớn, PNG strip
Kim Cương, map130, wave/AI Santa và hiệu ứng chưa đối chiếu giữ trạng thái chưa
xác minh.26 binding PNG finder chưa khớp revision byte Dark đã ghi rõ nguồn.
