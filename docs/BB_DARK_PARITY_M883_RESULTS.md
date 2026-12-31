# M883a: kết quả triển khai

Website đã chạy `bb-dark-coop-room-m883a-20261231`, runtime commit `698ef91` (core `5ced223`).

- Phòng PvE tổ đội thay bảng HTML ghép thêm bằng khung PvE gốc: gợi ý,
  kỹ năng Guild, bản đồ, độ khó và ô đóng thứ ba. Hai người vẫn là giới hạn thật.
- PvE đơn dùng cùng khung Guild/nhãn VIP gốc; tên tank theo đúng skin đang chọn.
- Nút PvE tổ đội chờ client sẵn sàng, tránh hiện có thể bấm trong lúc handler
  vẫn từ chối vì đang đồng bộ.
- Mật khẩu sai/đổi mật khẩu, mời và nhận lời mời, sẵn sàng, vào map201 đã thử
  bằng hai tài khoản trên staging. Kiểm tra cửa sổ 1280×800, 1024×768, 800×600.
- Guild, cửa hàng/hộp thoại mua hàng và trung tâm sự kiện đã qua kiểm tra hồi quy
  trên website; không thay luật giá/thưởng chưa có bằng chứng trong đợt này.

372 kiểm thử JavaScript đạt. Server không đổi: 283/283 Python trên Linux staging,
Windows 282 đạt + 1 bỏ qua. Kiểm tra cuối: 19 tệp origin/public,
68 tài nguyên phụ thuộc,
72 biến thể URL thực tế/gzip đều khớp; health 200, không có lỗi server mới.
Production kiểm tra 15 ảnh route và 3 ảnh phòng trống; không tạo trận, mua hàng,
nhận thưởng hay tiêu lượt PvE. Mỗi đợt cập nhật đều sao lưu và chỉ thực hiện khi
không có người chơi kết nối.

Chưa xác minh: 9 bitmap Flash khác revision Dark; mọi consumer đang hoạt động của
shortcut Guild; luật backend Dark ẩn, pool/tỷ lệ sự kiện, giá/quota, VIP payment;
các icon/SVIP6 lớn/strip Kim Cương và map130/Santa còn thiếu đã ghi ở báo cáo trước.
Đây là một đợt cải thiện có kiểm chứng, chưa phải xác nhận toàn bộ game đã hoàn thiện.

Chi tiết: [source và giới hạn](M883_PVE_ROOM_SOURCE.md),
[bằng chứng/hash](M883_RELEASE_EVIDENCE.json).
