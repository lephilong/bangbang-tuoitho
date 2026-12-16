# M834 — Giftcode, thư và trung tâm sự kiện

Bản phát hành: `bb-netzone-gifts-20261216w`.

Đối chiếu trực tiếp Netzone bằng phiên Chrome headless riêng. Tài nguyên gốc 11 component / 115 binding ảnh và 23 Activity được ghi nguồn/hash trong m834_gifts_catalog.js.

- ActSummerGiftFrame và popup InputValidateFrame gốc. Nhập mã/Enter, xác nhận, giữ operationId khi mất phản hồi; có danh sách bốn mã hiện hữu của máy chủ và lịch sử đổi/nhận.
- Giftcode gửi quà vào Hòm thư. Quyền nhận mã và thư được tạo trong một transaction; đổi lại cùng operationId trả biên nhận cũ. Ví/thể lực không đổi trước khi nhận thư. Giữ những mã đã nhận trước M834, không gửi lại quà cũ.
- Thư hệ thống dùng API nội bộ tin cậy, không mở quyền gửi thưởng qua payload người chơi. Giới hạn 30 thư, giữ thư còn quà; đầy hòm thư thì mã chưa được sử dụng. Ba loại tiền và phần thể lực được nhận cùng transaction native; đầy thể lực/vượt ví/lỗi serialize giữ toàn bộ quà trong thư. Xóa thư đã nhận vẫn giữ lịch sử giftcode.
- EmailFrame/EmailListRenderer gốc, sáu thư/trang, chưa đọc/tất cả, trang trước/sau, chọn/xóa thư, nhận toàn bộ quà, dọn thư đã đọc/đã nhận. Hiển thị tối đa 16 món qua vùng cuộn ngang; mã có thể lực hiển thị riêng đúng số lượng. Không mở gửi thư giữa người chơi.
- ActivityCenterFrame gốc với 23 mục; chọn xem thời gian, cấp, mô tả và ảnh quà tham khảo. Nút Trung tâm sự kiện không còn mở nhầm Giftcode. Dẫn đến cửa hàng thần bí, Lửa trại, vòng quay 23 trứng, quà trưởng thành và sảnh xếp hạng khi phù hợp.
- Các mục mùa vụ/mua chung/quỹ/online/roulette riêng hiện không có lối mở trong client Netzone quan sát được cũng giữ trạng thái đóng. Không suy ra điều kiện, xác suất hay tạo quà/thanh toán giả. Các tính năng thường trực đã có của máy chủ dùng lịch mở hiện hành; mô tả không hiển thị enum hay đường dẫn lập trình của dữ liệu tham khảo.

Kiểm tra: Python bao gồm giao dịch nhận thư thật, tài khoản khác, lost ACK, đầy 30 thư, rollback, đầy thể lực, mã cũ và xóa thư; JavaScript gồm route hoạt động/giờ/cấp và mailbox validator. Trình duyệt staging thực hiện chuỗi đổi mã → mở thư → nhận tiền/thể lực, kiểm tra cửa sổ hẹp và 23 mục hoạt động. Không đăng nhập tài khoản production của người dùng.

Đã qua 112 kiểm thử Python, 162 JavaScript. Browser staging nhận đủ tiền và thể lực, 23 mục và bốn kích thước, không lỗi JS. Production kiểm tra 51 file HTTP và màn hình đăng nhập công khai; không dùng tài khoản người dùng.
