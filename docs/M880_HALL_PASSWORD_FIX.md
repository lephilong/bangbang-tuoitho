# M880 — sửa mất kết nối khi sảnh có phòng PvP

## Lỗi đã tái hiện

Tạo một phòng PvP thường, rồi tài khoản khác tải danh sách sảnh (native 607).
`MultiplayerGate` truyền `password=int(room.locked)` vào hàm thật
`sixcube_server.serialize_room_info`, nhưng hàm này không nhận tham số đó.
Kết quả là `TypeError`, GATE bị đóng và client tự kết nối lại. Hộp tìm phòng
đang mở bị dọn đúng theo guard đổi phiên; ảnh/nút có thể chưa tải xong ở lúc
đó. Đây không phải bằng chứng thiếu PNG hoặc cần đổi kích thước nút.

Log staging trước sửa:
`/srv/bb-html5/backups/before-team-m880-20261230T161632Z/staging.log`.
Các lượt đỏ và ảnh/rect/network nằm trong
`E:\ToolLo\KiemTien\reports\bangbang-team\m880\native-find-staging-scope`.
Kiểm tra riêng cho thấy cả 29 PNG phụ thuộc có đúng bytes trên staging; 26
ảnh cũ cũng đã có đúng hash trên production. Không nhân bản hoặc thay ảnh
để che lỗi kết nối.

## Bản sửa

- Bỏ keyword không tồn tại ở callsite 607; giữ nguyên layout RoomInfo hiện
  hành: 5 u32, 3 u8, UTF name, u32 team ID. Không thêm byte password hoặc đoán
  lại ý nghĩa `isValidate`.
- Mật khẩu vẫn được kiểm tra bằng RoomHub trên máy chủ. Dữ liệu mật khẩu,
  hash và salt không đi vào gói danh sách phòng; không đổi rate limit hoặc
  thuật toán lưu mật khẩu.
- Khi bấm Gia nhập ở một hàng không có metadata khóa, nếu lệnh phòng xác
  thực trả đúng `password_required`, mở `FindRoomFrame` gốc đã điền/khóa mã
  phòng. Chỉ mở khi account, generation, screen token, màn hall và phase
  lobby vẫn đúng; không nuốt các lỗi khác. Đây là adapter của dự án, không
  phải một trường lock mới trong giao thức native.
- Huy hiệu khóa cho mọi hàng native vẫn chưa có hợp đồng nguồn riêng; không
  gọi adapter phản hồi mật khẩu là đã khôi phục toàn bộ RoomInfo của Dark.

## Kiểm tra

`tests/test_hall_room_wire.py` gọi GATE thật với bộ serialize sản xuất cho cả
phòng mở và phòng khóa. Trước sửa cả hai subcase đều lỗi đúng TypeError;
sau sửa cùng test đạt, frame đúng và việc tải danh sách không bỏ khóa phòng.
Test còn kiểm tra mật khẩu không xuất hiện trong bytes và việc gia nhập vẫn
được kiểm soát. Test không dùng bộ wire giả nhận mọi keyword.

`tests/staging_m880_native_find.py` kiểm tra giao diện trên staging riêng:
hàng phòng → yêu cầu mật khẩu → khung gốc → sai/đúng mật khẩu → vào phòng,
cùng với hộp sửa mật khẩu hiện có và xóa khóa. Script chặn âm thanh, chỉ dùng
tài khoản QA tạm, ghi trạng thái lỗi/ảnh và dọn phòng trong finally. Kết quả
cuối cùng được ghi trong báo cáo phát hành M880.

Vì có thay đổi máy chủ, phát hành M880 phải dùng quy trình backup và restart
một lần sau hai kiểm tra không có kết nối người chơi/checkpoint đang hoạt
động; không dùng nhánh deploy chỉ frontend dự kiến ban đầu. Không có migration.
