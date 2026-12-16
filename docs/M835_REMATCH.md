# M835 — Về phòng và chơi lại PvP

Bản phát hành `bb-netzone-rematch-20261216x`.

Đối chiếu client công khai Netzone: nút Back gọi returnToLobby(true), giữ phòng; Exit rời phòng. Áp dụng cho phòng tự do, giữ mã phòng, mật khẩu và đội. Ghép ngẫu nhiên/xếp hạng/quân đoàn tiếp tục kết thúc theo luồng riêng hiện hành.

- Máy chủ xác nhận trận đã kết thúc, đúng sceneId và UUID trước khi trả về phòng. Mỗi vòng có sceneId mới. Phản hồi lặp của vòng cũ không tác động vòng đang chọn tank hoặc đang đánh.
- Thành viên còn xem kết quả có trạng thái result_pending; chưa thể sẵn sàng hoặc bắt đầu vòng tiếp theo. Chủ phòng trở lại sẵn sàng, khách tự sẵn sàng sau khi về phòng.
- Dọn trận hoàn tất khi các người chơi đã rời kết quả; xử lý khách mất kết nối/bị mời khỏi phòng mà không giữ trận cũ chặn vòng mới. Không tạo phần thưởng hoặc lịch sử lần hai.
- Frontend đợi xác nhận gắn đúng phòng trước khi quyết định giữ phòng hay ra sảnh; giữ bảo vệ phiên/tài khoản hiện hành.

Đã qua 120 kiểm thử Python, 166 JavaScript. Hai tài khoản QA riêng trên staging chạy hết một trận bản đồ 19, trở về cùng phòng có mật khẩu, chặn bắt đầu khi khách còn xem kết quả, rồi cùng vào trận thứ hai có sceneId khác. Không lỗi JavaScript. Đọc SQLite staging xác nhận mỗi người chỉ một lịch sử trận hoàn tất, chung UUID. Không đăng nhập tài khoản production.

Phòng là trạng thái của tiến trình máy chủ hiện hành, không cam kết khôi phục nguyên phòng sau khi máy chủ khởi động lại. Lịch sử kết quả đã hoàn tất được lưu bền vững. Không suy ra xác suất/phần thưởng máy chủ Netzone không công khai.
