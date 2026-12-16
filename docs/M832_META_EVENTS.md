# M832 — Lửa trại, thần bí, điểm danh tháng và đổi đồ

Bản phát hành: `bb-netzone-meta-20261216u`.

Đã đối chiếu trực tiếp Netzone bằng Chrome headless riêng. Nguồn giao diện và bảng vật phẩm/công thức công khai được ghi URL và SHA-256 trong `m832_meta_catalog.js`; tài nguyên chạy tại máy chủ của dự án. Không dùng phiên trình duyệt hoặc tài khoản production của người dùng.

- Khôi phục khung gốc Lửa trại, Cửa hàng thần bí, lịch điểm danh 42 ô, đổi vật phẩm, VIP và đặc quyền VIP. Tự co theo cửa sổ; giữ bố cục trong màn hình dọc.
- Lửa trại: 5/50 Mảnh Củi đổi 1/10 Củi; mỗi Củi nhận một trong 11 trứng; mốc chung 50/200/500/1000, nhận riêng từng người/ngày. Bốn rương có consumer thưởng cố định. Hoàn tất 10 trận xếp hạng/ngày nhận 10 Mảnh Củi. Không tính bỏ trận; không mất tiến trình khi lịch sử bị cắt.
- Thần bí: sáu ô dùng chung toàn máy chủ, 10 lượt mỗi ô/kỳ, một lần mua/người/ô; giá quan sát 599 Xu Vàng, đổi kỳ theo giờ. Giao dịch kiểm tra lại kỳ, tồn kho và ví dưới cùng khóa SQLite.
- Điểm danh một lần/ngày theo giờ Việt Nam; mốc 5/12/21 trong tháng, thứ tự nhận bắt buộc. Giữ lịch đã nhận của điểm danh cũ và ngăn nhận trùng qua API cũ/mới. Chu kỳ quà ngày dùng ngày trong tháng modulo 7; phần xem trước nêu đúng thưởng thật.
- 146 công thức có kiểm tra vật liệu, loại tiền, số lượng, quyền sở hữu Tank và giới hạn túi. Thẻ Tank dùng iReuseB làm cấp thưởng (0 → LV1, phần lớn LV5), ABI được kiểm tra trước commit. Đổi 100 mảnh trong vòng quay dùng cùng công thức để không lệch cấp.
- Mở rộng registry trứng/mảnh; các trứng Việt hóa bao phủ 90 loại Tank, cộng hộp Groot đã có consumer được rà trước đó thành 91 loại. Hộp Groot/trợ thủ giữ chính sách cũ 10% quà chính / 90% vật liệu, không tự đổi xác suất. Các trứng mảnh mới dùng luật đã công bố M831.
- VIP hiển thị từ vipTime/vipPoints thật. Nút nạp/mua bị khóa giống Netzone hiện tại; không tạo gói thanh toán giả. Các phúc lợi cũ vẫn còn trong bảng phúc lợi hiện hữu.

## Giới hạn xác minh

Pool xoay và xác suất máy chủ riêng Netzone không được công bố: bản này chọn đều sáu bundle từ pool trứng/mảnh/vật liệu đã có consumer, lưu cố định theo kỳ. Luật chọn ngày điểm danh cũng được công bố rõ trong bản này. Không ghi nhận các phần này là giống 100% máy chủ Netzone. Một số ảnh vật phẩm phụ không còn tồn tại ở nguồn được thay bằng icon mảnh cùng tank hoặc biểu tượng quà chung có tên thật; không gắn nhầm ảnh khác.

## Kiểm tra và dữ liệu

94 kiểm thử Python và 159 JavaScript qua. Trình duyệt thử riêng đã mua hàng 599 Xu Vàng, điểm danh thật, mở cả năm bảng và đặc quyền VIP, thử bốn kích thước cửa sổ, không lỗi JavaScript. Bài kiểm tra domain chạy trên database staging riêng: toàn bộ công thức và consumer trứng dùng template thật. Phần chứng cứ lưu trong outputs của phiên làm việc.

Biên nhận theo tài khoản + operationId, lưu cùng giao dịch nhận/trừ đồ/tiến trình/tồn kho. Khôi phục biên nhận sau mất phản hồi; ngăn GET cũ ghi đè POST mới; hủy/bỏ phản hồi khi đổi phiên. Migration chỉ thêm bảng, không thay seed hay phát quà tự động. Triển khai có kiểm tra preimage, sao lưu SQLite và code, kiểm tra gzip/HTTP; lỗi health tự hoàn nguyên code.
