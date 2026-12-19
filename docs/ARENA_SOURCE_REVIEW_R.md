> Website đã chạy bản q và đã xác minh trực tiếp. Xem [trạng thái triển khai và rà nguồn mới nhất](ARENA_Q_LIVE_AND_SOURCE_S.md).

# Rà nguồn bổ sung — giữ nguyên bản game q

Lần rà này chưa tìm được geometry map130 hoặc phần thực thi `suicide01_ai`
gốc. Đợt này cập nhật bằng chứng nguồn và trạng thái triển khai. Bản game q
đã kiểm thử vẫn được ghim trong hàng chờ.

## Website và hàng chờ

- Kiểm tra trực tiếp trình duyệt riêng: HTTP200, form đăng nhập hiện được,
  meta build vẫn là `bb-source-extras-20261219i`.
- Bản q chưa lên website. Hàng chờ runtime commit
  `c6c82a083bc994241d15742504cdaa4bcb998fe8` đang chạy; hash mã triển khai
  đúng, production khỏe, còn hai kết nối native.
- Hai kết nối native đi qua hai socket HTTP/WebSocket còn mở trên máy chủ.
  Đây là số kênh kết nối, không phải bằng chứng có hai người chơi. Tab game
  còn giữ kênh kết nối vẫn làm hàng chờ tiếp tục chờ dù không đang trong trận.
- Giữ điều kiện đã chọn: ba lần không còn kết nối, cách nhau 15 giây, hết hạn
  sau 24 giờ. Không ngắt phiên đang mở hoặc khởi động lại để ép triển khai.
  Mốc kiểm tra và thời hạn gần đúng nằm trong
  [ARENA_EVENTS_Q_DEPLOYMENT.json](evidence/ARENA_EVENTS_Q_DEPLOYMENT.json).

## Các nhánh tìm kiếm mới

1. Manifest còn có XML editor `zh_CN/map/data130.xml`, ánh xạ tới
   `zh_CN/map/ca18b6f5f2d88b3b4767da5a90be31d3.xml`. Kiểm tra thêm XML của
   map80/81 làm đối chứng, dùng cả tên thường/tên ánh xạ trên bốn nguồn:
   24 lần đọc, chưa có XML geometry dùng được.
2. Sáu phản hồi HTTP200 trên website hiện tại đều cùng một XML80 byte, root
   `config`, chỉ có `localDatas`, SHA256
   `f2f0ee853da2f9b15293db8dc110b464a30451539920820c4a0b12b5c791d48c`.
   Không có `mapHeader`, block, điểm sinh, đường NPC hoặc wave. Loại các
   phản hồi này; không coi HTTP200 hay XML hợp lệ là bản đồ gốc đã tìm thấy.
3. Lịch sử GitHub cho đường XML130 ánh xạ nói trên không có commit. Quét thêm
   các cây fork đã tải, lần này bao gồm mọi tệp mới/thay đổi trong `/map/`,
   `/maps/`, `.lua` và tên XML130: không có ứng viên mới.
4. Tìm dưới tên gốc Trung Quốc “坦克堂”, xem thêm kho cộng đồng Flurando/tkt-ce.
   Cây kho đầy đủ không chứa dữ liệu map130; chưa xác minh được AI Santa gốc.
   Không nhập luật của dự án cộng đồng thành luật gốc.
5. Tìm được tên máy chủ tài nguyên cũ `rez.tankt.iwan4399.com` từ iframe trong
   [bài thông báo 2017](https://news.07073.com/zixun/1564812.html), và
   `rez.vn.tanktang.com` từ chỉ mục lưu trữ có trang loader cũ. Hai tên máy
   chủ này chưa chứng minh có map130.
6. Thử 24 đường map/XML thường trên hai host cũ với HTTP/HTTPS: không nhận
   được phản hồi HTTP dùng được. Truy vấn chỉ mục lưu trữ có bộ lọc cụ thể
   bị hết thời gian. Đây là nhánh chưa xác minh, không kết luận tệp không tồn tại.
7. Tìm các tên data130/binary/XML ánh xạ và suicide01 trong workspace Codex;
   kiểm tra tên tệp nguồn thường ở thư mục game liên quan: chưa thấy nguồn
   bổ sung. Không có biến thể `.MAP`, `.map.gz`, `.map.zip` trong cây upstream
   đã tải. Manifest tài nguyên client không cung cấp tệp server script Lua/AI.

Bằng chứng đường dẫn, HTTP, hash và phạm vi kiểm tra:
[ARENA_SOURCE_AUDIT_R.json](evidence/ARENA_SOURCE_AUDIT_R.json).

## Phần vẫn chưa xác minh

- Geometry data130 và bản đồ Bóng lửa gốc; game vẫn dùng map34 thử nghiệm.
- Thực thi `suicide01_ai`, điều kiện đổi wave và mốc tính `beginSecond` gốc.
- Hướng/tốc độ ném quà, vòng đời Santa và tác động lên bò đang sống của lệnh
  `REMOVE_CREATE_AI_POINT` trên máy chủ gốc.

Bản thử và kết quả 227 bài Python (1 bỏ qua), 281 bài JavaScript cùng QA trận
đã ghi trong [báo cáo q](ARENA_EVENTS_Q.md) được giữ nguyên. Lần rà này kiểm
tra lại HTTP, hash, tiến trình triển khai và các ứng viên dữ liệu nguồn. Chưa
có phép so với máy chủ AI gốc.
