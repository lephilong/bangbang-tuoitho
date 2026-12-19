> Website đã chạy bản q và đã xác minh trực tiếp. Xem [trạng thái triển khai và rà nguồn mới nhất](ARENA_Q_LIVE_AND_SOURCE_S.md).

> Rà nguồn bổ sung và trạng thái website mới hơn: [báo cáo r](ARENA_SOURCE_REVIEW_R.md). Build game vẫn là q đang chờ, không có build r.

# Santa: bảo toàn quà và kiểm tra nguồn — bb-arena-20261219q

Bản q sửa hai lỗi của bản p và mở rộng tìm kiếm nguồn. Chưa khôi phục được
map130 hoặc `suicide01_ai` gốc. Điều kiện chuyển wave và mốc tính
`beginSecond` của máy chủ gốc vẫn chưa được chứng minh.

## Đã sửa và tái hiện trước khi sửa

- Khi có 23 thẻ trên đất và một quà Santa đang bay, thẻ từ vật cản/NPC khác
  có thể lấy nốt chỗ trống. Quà Santa đáp thì không tạo được thẻ. Bản q giữ
  chỗ cho quà đang bay trong giới hạn dùng chung 24; giải phóng chỗ khi đáp
  hoặc hủy. Đây là sửa tính nhất quán của giới hạn thử nghiệm.
- Một callback cập nhật bản đồ đến muộn vẫn có thể cho Santa tuần tra hoặc
  sinh NPC sau khi kết quả đã chốt. Bản q dừng toàn bộ cập nhật sự kiện ngay
  khi trận kết thúc; không đổi điểm/kết quả đã chốt.

Hai ca kiểm tra đã thất bại trên bản p, sau đó đạt trên bản q. Luật nguồn
chưa xác minh được giữ nguyên, không dùng bản port cộng đồng làm chứng cứ gốc.

## Tìm nguồn lần này

- Kiểm tra header 36 byte của 133 tệp `.map` tại revision
  `c1cf0f2bec9a35ee16066c47800703027d9b80e2` của BangBang_Offline. Không tệp
  nào có ID130 trong header; không lỗi tải. Có các phiên bản1006/1007/1009/1010.
  Chỉ kiểm tra header, không suy ra geometry hoặc gắn ID cho header có ID0.
- Liệt kê 161 fork, kiểm tra cây tệp đầy đủ của 13 fork có push sau upstream:
  không có dữ liệu map/AI/wave liên quan mới hoặc thay đổi. Phạm vi này không
  phải rà mọi lịch sử commit của toàn bộ fork.
- Xem các tệp thường của JunnDung/BangBang-Classic tại revision
  `7e67a137324fcd280fa5cc2f70f38fdee85d472c`. Metadata130 ghi
  `hasMapJson=false`, không có thư mục map130/map.json trong cây tệp. Ảnh xem
  trước và metadata này không đủ khôi phục geometry; đây là bản port cộng đồng.
- Rà thêm mười bảng dữ liệu có tên NPC/map/script/rule/param. Tìm thấy tên
  `suicide01_ai` trong AINpcArms, chưa tìm thấy phần thực thi AI hay điều kiện
  chuyển wave trong các dữ liệu đã xem.

Công cụ kiểm tra header: `tools/audit_arena_map_headers.py` (revision được ghim,
chỉ đọc). Bằng chứng: [ARENA_MAP_HEADERS_Q.json](evidence/ARENA_MAP_HEADERS_Q.json)
và [ARENA_SOURCE_AUDIT_Q.json](evidence/ARENA_SOURCE_AUDIT_Q.json).

## Diễn giải đã làm rõ

- Source có trường `waveIndex`, `beginSecond` và mã lệnh5/6. Việc tính
  `beginSecond` từ đầu wave là lựa chọn bản thử; chỉ đọc serializer của client
  chưa chứng minh được mốc tính đó trên máy chủ gốc.
- `iLifeTime=1000` là giá trị giới hạn tồn tại trong bảng kỹ năng. Bản thử
  dùng chuyến bay cố định1000ms; chưa có tốc độ/thuật toán ném quà gốc để
  khẳng định chuyến bay của bản gốc cũng dài đúng một giây.
- Giữ lịch thử 240 giây, wave 1/2/3 bắt đầu ở 0/120/180; bản ghi Santa2422/hội thoại3103 tại
  wave1+160 bị hủy khi đã rời wave1. Chưa xác minh trường hợp gốc kích hoạt
  bản ghi này. Giữ cách chọn 16 hướng đi bộ được, thay Santa và giữ bò đang
  sống khi khóa điểm sinh như bản p; các mục này vẫn là cấu hình riêng.
- Map130 vẫn thiếu, Bóng lửa vẫn dùng map34 thử nghiệm. Các phần chưa đối
  chiếu khác của [bản p](ARENA_EVENTS_P.md) chưa được coi là hoàn tất.

## Kiểm tra và cập nhật

227 bài Python đã chạy (1 bỏ qua), 281 bài JavaScript đạt. Trận thử 8/6/10
người, 24 thư thưởng không cấp trùng, giữ chỗ đáp quà tại giới hạn 24 và
không phát packet sau kết quả đều đạt. Chrome riêng xác nhận build q,
vẽ Santa/quà bay/SWF đáp và thẻ 20 điểm; không lỗi JS/hash/tài nguyên.

Kết quả thử nằm trong [ARENA_EVENTS_Q_VALIDATION.json](evidence/ARENA_EVENTS_Q_VALIDATION.json).
Trạng thái GitHub/website ghi trong [ARENA_EVENTS_Q_DEPLOYMENT.json](evidence/ARENA_EVENTS_Q_DEPLOYMENT.json).

Khi kiểm tra đầu lượt, website vẫn là build i và bản p đang chờ hai kết nối
native thoát. Bản q thay hàng chờ p sau khi kiểm thử. Chỉ triển khai sau ba
lần không còn kết nối, cách nhau 15 giây, tối đa 24 giờ; có backup code/DB,
kiểm tra hash/health/HTTP và rollback code. Không triển khai DB QA. Một bản
đang xếp hàng chưa phải là bản đang chạy trên website.
