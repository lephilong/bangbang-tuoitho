# Đối chiếu tính năng Bang Bang — 16/12/2026

Chuẩn giao diện: Netzone. Bổ sung thao tác và khả năng đọc từ CF4VN.
Đây là sổ theo dõi triển khai; “có mã” không đồng nghĩa đã giống hoàn toàn.

| Nhóm | Hiện trạng | Cần tiếp tục |
|---|---|---|
| Đăng nhập/khôi phục kết nối | Đã có và đã kiểm tra màn hình đăng nhập công khai | Theo dõi lỗi kết nối thực tế |
| Sảnh/menu, chat riêng | Đã cập nhật Netzone, có API kiểm tra thành viên | Đối chiếu thêm menu theo từng tài khoản |
| Gara/tank/skin | Đã cập nhật khung, tìm kiếm, xem trước và trang bị | Kiểm thử từng skin trong trận với nguồn tham khảo |
| Cửa hàng/túi đồ/tinh thể | Có giao dịch máy chủ và xác nhận | Tiếp tục đối chiếu toàn bộ nhánh nâng cấp |
| Tạo phòng/mật khẩu/ngẫu nhiên/chờ | Đã kiểm tra hai tài khoản và hủy ghép | Kiểm thử nhiều tài khoản đồng thời |
| Chọn tank/tải trận | Đã cập nhật Netzone, kiểm tra vào trận thật | Theo dõi mạng chậm và nhiều skin |
| Kết quả PvP | Đã cập nhật bố cục gốc, kiểm tra kết thúc/về sảnh | Trở lại phòng cũ cần thay đổi vòng đời máy chủ |
| HUD/bảng G/chat/tín hiệu | Đợt hiện tại cập nhật và kiểm tra | Tiếp tục các bản đồ, trạng thái chết/quan sát |
| Kỹ năng 91 tank và 325 skin | Có catalog/tài nguyên và triển khai trước đó | Chưa xác nhận từng kỹ năng bằng trận trực tiếp cho mọi tank |
| Giftcode | Có API, chống nhận lặp theo tài khoản | Đối chiếu giao diện gốc và lịch mã mới |
| Điểm danh tháng | M832: lịch gốc 42 ô, mốc 5/12/21, migration và chống nhận trùng API cũ/mới | Quy luật chu kỳ 7 ngày được công bố; chưa xác minh máy chủ riêng |
| Vòng quay 23 trứng | M831: khung/hiệu ứng gốc, 12 ô, quay 1/10, 23 trứng đổi bằng Vé VP; 4 nhiệm vụ, mua vé, quỹ chung/lịch sử, mở trứng/đổi 100 mảnh; biên nhận chống trừ lặp | Xác suất riêng của Netzone không công khai. Máy chủ này công bố 12 ô đồng xác suất; xem chi tiết M831 |
| VIP | M832: khung gốc, cấp/expiry thật, trang đặc quyền, khóa nạp giống Netzone hiện tại; giữ phúc lợi cũ | Nạp thật chưa mở tại nguồn tham khảo |
| Tiếp tế/đổi vật phẩm | M832: 146 công thức gốc, dùng chung giao dịch; kiểm tra trên template thật | Tiếp tục nhánh tiêu thụ vật phẩm khác |
| Quà trưởng thành | M831: khung gốc và 58 mốc lấy từ dữ liệu Netzone; cấp nhân vật/tank/trợ thủ/lực chiến; kiểm tra tiến trình máy chủ, nhận một lần | Nút Netzone hiện không mở bảng; giao diện khôi phục theo descriptor gốc. Chưa mở phần nạp hằng ngày |
| Lửa trại | M832: đổi Củi, 11 trứng, 4 mốc chung, nhiệm vụ 10 trận, mở 4 rương; đã kiểm tra dữ liệu thật | Theo dõi kỳ đặt lại hàng ngày |
| Cửa hàng thần bí | M832: 6 ô, kỳ giờ, tồn kho chung, mua 1 lần/ô/người, biên nhận | Pool/xác suất xoay riêng Netzone chưa công bố |
| Nạp tiền | Chưa mở | Cần nhà cung cấp và cấu hình thanh toán thật |
| Nhiệm vụ/thư/bạn bè | Có module và API | Kiểm thử/đối chiếu từng tác vụ trong đợt tiếp theo |
| Guild/Lãnh thổ chiến/quân hàm | Có module riêng | Cần kịch bản nhiều tài khoản để đối chiếu đầy đủ |
| PvE/Boss thế giới/trợ thủ | Có module/tài nguyên và vòng đời riêng | Tiếp tục đối chiếu phần thưởng, giao diện và từng chế độ |
| Sự kiện theo mùa/nạp tích lũy/ưu đãi | Chưa có bằng chứng hoàn chỉnh | Cần đối chiếu từng lịch/luật; không thay bằng phần thưởng giả |

Ưu tiên tiếp theo: giao diện/luật điểm danh; cửa hàng thần bí; lửa trại;
sau đó các nhánh Guild/PvE/Boss và sự
kiện theo mùa. Chỉ mở tính năng khi thao tác, xác nhận, phần thưởng và nhận lại
sau mất kết nối đã kiểm thử. Dữ liệu kiểm thử dùng tài khoản/môi trường riêng.
