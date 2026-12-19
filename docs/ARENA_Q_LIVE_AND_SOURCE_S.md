# Bản q đã chạy trên website — xác minh triển khai và rà nguồn

Website chính đã chạy **bb-arena-20261219q**:
https://bangbang.goltong.io.vn/html5/?v=bb-arena-20261219q

Runtime commit: `c6c82a083bc994241d15742504cdaa4bcb998fe8`.
Trạng thái hiện tại thay cho trạng thái chờ trong các báo cáo trước.

## Triển khai và kiểm tra thực tế

- Tiến trình triển khai đã hoàn thành sau khi xác nhận không còn kết nối native.
  Có backup code/DB trước thay đổi, khởi động lại và kiểm tra sức khỏe đạt.
- 85 tệp runtime trên máy chủ được đối chiếu với bản đã ghim. DB thử nghiệm
  được giữ riêng; DB production tiếp tục là dữ liệu hiện có.
- Trình duyệt in-app riêng hiện màn hình đăng nhập, meta build q, không có
  console error. Tab xác minh đã đóng sau kiểm tra.
- 45 tệp công khai khớp từng byte. HTML ứng dụng khớp bản phát hành sau khi
  tách đúng một thẻ analytics được Cloudflare thêm. Tất cả đường URL module
  được lấy từ importmap thực tế, gồm các URL có version p được q tiếp tục dùng
  vì nội dung client tương ứng giữ nguyên.
- API Giải đấu vui vẻ và Bóng lửa đã hiện diện; khi chưa đăng nhập trả 401 như
  thiết kế. Ba bảng bb_arena_requests/weeks/awards đã được khởi tạo.
- Phiên web cũ của chủ dự án được sao lưu riêng rồi kết thúc theo yêu cầu
  triển khai sau khi chủ xác nhận đã đóng tab. Dữ liệu nhân vật được giữ nguyên.
  Người chơi đăng nhập lại để test.

Bằng chứng:
[ARENA_EVENTS_Q_DEPLOYMENT.json](evidence/ARENA_EVENTS_Q_DEPLOYMENT.json),
[ARENA_Q_PUBLIC_VERIFICATION_S.json](evidence/ARENA_Q_PUBLIC_VERIFICATION_S.json).

Các bộ kiểm tra 227 bài Python (1 bỏ qua), 281 bài JavaScript và trận 8/6/10
người trên DB QA riêng đã ghi trong [báo cáo q](ARENA_EVENTS_Q.md). Bước sau
triển khai lần này kiểm tra website, tài nguyên, API và schema production.

## Rà nguồn bổ sung

- Tìm mã GitHub theo suicide01_ai, có cả tìm kiếm fork và loại repo hiện tại.
  Những kết quả không giới hạn repo chỉ trỏ lại tài liệu/triển khai của chính
  dự án này; không dùng chúng làm bằng chứng độc lập cho AI gốc.
- Tìm data130.xml/data81.xml theo tên. Kết quả tên gần giống thuộc dự án khác,
  không có tệp đúng basename của bản đồ cần tìm.
- Liệt kê nhánh của 15 kho liên quan, đối chiếu 8 nhánh phụ với upstream.
  Trong danh sách tệp thay đổi chưa có ứng viên map/XML/Lua/Santa mới theo
  các đường dẫn đã lọc. Đợt rà này không phải kiểm tra từng dòng mọi nhánh.
- GitHub code search không lập chỉ mục đầy đủ tệp binary, tệp lớn và toàn bộ
  lịch sử. Kết quả rỗng không chứng minh nguồn đó không tồn tại ở nơi khác.

Chi tiết query, revision và giới hạn kiểm tra:
[ARENA_SOURCE_AUDIT_S.json](evidence/ARENA_SOURCE_AUDIT_S.json).

## Phần còn thiếu/chưa xác minh

- Data130 geometry vẫn chưa tìm được; Bóng lửa tiếp tục dùng map34 thử nghiệm.
- Chưa có phần thực thi suicide01_ai, điều kiện chuyển wave và mốc tính
  beginSecond của máy chủ gốc.
- Hướng/tốc độ ném quà, vòng đời Santa và cách xử lý NPC đang sống khi xóa
  điểm sinh vẫn chưa đối chiếu máy chủ gốc.

Giữ nguyên cấu hình thử đã công bố: trận240 giây, wave 1/2/3 ở giây0/120/180,
quà bay1000ms, chọn trong16 hướng có điểm đáp đi bộ được. Bản ghi wave1+160
bị hủy khi đã sang wave2; chưa xác minh điều kiện gốc của bản ghi này. Đợt rà
nguồn mới không làm phát sinh một build game khác q.

Để test Santa qua sự kiện: Giải đấu vui vẻ mở13–14h và19–20h giờ Việt Nam,
cần ít nhất2 người thật, không ghép bot. Map80/81 được chọn theo trọng số50/50.
Các giới hạn/luật riêng khác được hiển thị trong bảng sự kiện và báo cáo q.
