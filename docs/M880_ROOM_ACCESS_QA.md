# M880 — nghiệm thu hộp tìm phòng

## Fixture có kiểm soát

`tests/browser_m880_room_access.py` cùng `tests/lobby_hud_scene.html?mode=access`
khởi tạo M8UI thật với client giả trong trang; không gửi join/đổi mật khẩu tới
máy chủ. Lượt cuối dùng main runtime `417612f`, ba cỡ 1280×800, 1024×768,
800×600; artifacts `E:\ToolLo\KiemTien\reports\bangbang-team\m880\room-access-final-verified`.

- Cả ba cỡ đạt. Frame 358×258; input x74/y82 và y148/210×35; nút xác nhận
  x119/y206/120×35; đóng x319/y15/24×24, chuẩn hóa theo stage. Sai số dưới
  0,00004 CSS pixel ở các phép đo có phần lẻ; không bị cắt.
- Gõ thật qua bàn phím xác nhận giới hạn mật khẩu16; mã phòng chỉ giữ6 chữ
  số. Mã thiếu không gọi client. Mã truyền vào khóa sửa khi được điền sẵn.
- Pending khóa nút; lần gửi thứ hai không gọi thêm; Escape lúc pending không
  đóng. Tab/Shift-Tab đi qua và cuộn vòng đúng4 control. Đóng trả focus.
- Scope validator dọn hộp khi đổi account, generation, phase hoặc screen
  token. Thành công giả dọn ô mật khẩu; Edit vẫn là hộp local đã ghi rõ,
  giữ trường16 ký tự và gửi chuỗi rỗng khi xóa khóa.
- Không page exception hoặc HTTP ghi bị chặn. Các cờ passwordCleared, Tab,
  phạm vi và hình học đều nằm trong điều kiện pass; lỗi trả exit status khác0.

## Luồng ghi thật trên staging

`tests/staging_m880_native_find.py` đã đi qua hàng phòng thật, phản hồi
`password_required`, khung gốc điền sẵn mã, từ chối mật khẩu sai và vào phòng
bằng mật khẩu đúng. Sau đó chủ phòng đổi/xóa mật khẩu qua hộp hiện hành;
thành viên giữ nguyên, cả hai rời về sảnh. Artifacts
`E:\ToolLo\KiemTien\reports\bangbang-team\m880\native-find-staging-final`.

Lỗi native607 làm ngắt GATE đã được tái hiện và sửa trước lượt xanh này; xem
`M880_HALL_PASSWORD_FIX.md`. PNG cũ đúng hash, không cần sao chép thêm26 ảnh.
Test hai trang headless đưa đúng trang lên foreground ảo và đợi ảnh/kích
thước thật trước khi click; không dùng force-click hoặc đổi kích thước giả.
Những `ERR_FAILED` do chủ động chặn media được giữ trong report; một HTTP400
ở chat poll cũng được lưu, chưa quy kết là lỗi kết quả phòng. Không tuyên bố
mọi console/network request của cả game đều sạch.

## Website sau triển khai

`tests/browser_m880_public_room.py` dùng HTML, import map, module, catalog và
ảnh thực của website; không override UI. Chỉ expose biến app để đo/đặt guard.
Tạo tài khoản QA tạm, mở Tìm phòng qua nút thật, kiểm tra mã thiếu và Escape;
mọi lệnh ghi phòng bị chặn nếu lỡ gọi. Không join, tạo phòng, chơi trận hoặc
đổi mật khẩu production. Ba cỡ đều đạt, hình học dưới0,00004 pixel, ảnh21/21
tải được, page errors0 và room writes0. Artifacts
`E:\ToolLo\KiemTien\reports\bangbang-team\m880\room-public-final`.

Khung EditRoomPasswordFrame gốc chưa phát hành vì thiếu đúng glyph xóa mật
khẩu; đây là giới hạn được ghi rõ, không thay bằng ảnh khác revision.
