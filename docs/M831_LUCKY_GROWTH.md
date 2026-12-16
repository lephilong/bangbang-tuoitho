# M831 — Vòng quay 23 trứng và quà trưởng thành

Bản phát hành: `bb-netzone-lucky-growth-20261216t`.

## Đối chiếu

- Nguồn: https://netzone.id.vn/play, tài khoản tham khảo do chủ dự án cung cấp; trình duyệt Chrome headless riêng. Không dùng trình duyệt/máy tính đang mở của người dùng.
- Descriptor UI công khai SHA-256: `8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`.
- Bảng menu công khai SHA-256: `91f073e9b1f95d397bd199a9ee1547168f79bcc37fc2f996034bad4bd9ebaa9a`.
- `m831_event_catalog.js`: 10 component gốc, 147 binding ảnh có SHA-256/kích thước/nguồn; ảnh và 3 atlas hoạt ảnh được phục vụ tại website này. Thêm CSS bố cục vòng quay từ stylesheet công khai của Netzone.
- Tên “23 trứng” chỉ danh mục đổi quà. Bàn quay có 12 ô; mỗi lượt dùng 1 Vé Vòng Quay, cộng 50 Xu Khóa vào quỹ. Quỹ khởi tạo bằng 0, chỉ tăng qua lượt quay thật; lịch sử chỉ ghi giao dịch đã commit của máy chủ này.
- 23 loại trứng, giá đổi 6 Vé VP, số lượng quà trong 12 ô và 4 nhiệm vụ (2/2/4/2 vé) lấy theo giao diện/dữ liệu tham khảo.
- Hộp mua vé trực tiếp của Netzone hiển thị 100 Xu Vàng hoặc Xu Khóa/vé, hạn 100/ngày. Mô tả vật phẩm cũ ghi 300/20; bản này dùng giá/hạn đang hiện trong hộp mua và mô tả nhất quán.

## Luật và các khác biệt được công khai

- Xác suất server Netzone không có trong mã client. Máy chủ này dùng 12 ô đồng xác suất (1/12), ghi trong API và Thể lệ; không tuyên bố sao chép xác suất riêng của Netzone.
- 24 trứng tank (23 đổi quà + Hulk) dùng mô tả công khai: 90% 1–5 mảnh, 5% Tank LV1, 5% nhóm Bạc/nguyên liệu. Các lựa chọn trong mỗi nhóm đồng xác suất. Luật trùng của máy chủ này: nếu đã sở hữu tank vĩnh viễn, nhánh tank nhận 5 mảnh; thể lệ ghi rõ. 100 mảnh đổi 1 tank; không trừ mảnh khi đã sở hữu.
- Hai trứng Kì Lân tiếp tục dùng consumer hộp trợ thủ đã có: 10% trợ thủ / 90% nguyên liệu; không thay đổi luật các hộp trong shop cũ.
- Icon `simaegg.png` của Netzone không tồn tại; dùng icon mảnh đúng tank thay cho ảnh lỗi. Vé quay dùng icon `niudanquan.png` đang xuất hiện trong giao diện tham khảo.
- Nút Quà trưởng thành tại Netzone chưa mở nội dung trong lần kiểm tra. Khôi phục `GrowthGiftFrame`/`GrowthGiftQuestItemRender`, dùng đủ 58 mốc công khai: 26 cấp nhân vật (15–40), 5 cấp tank (2–6), 8 cấp trợ thủ (30–65), 19 lực chiến trợ thủ. ID mốc phân biệt điều kiện; không dùng chung trường `nCheckType=5` bị trùng trong dữ liệu tham khảo. Tiến trình lấy từ world/garage/túi và công thức lực chiến trợ thủ hiện có.
- Phần nạp hằng ngày không mở: chưa có tích hợp thanh toán. Các phần lửa trại/cửa hàng thần bí và sự kiện khác còn ghi trong sổ đối chiếu; bản này không tuyên bố hoàn tất toàn bộ game.

## Giao dịch

`GET /api/netzone-events/status` và `POST /api/netzone-events/action` yêu cầu cookie đăng nhập; nhân vật được suy ra từ tài khoản. Client chỉ gửi hành động, mã giao dịch và tham số hữu hạn; không gửi điều kiện, giá, tiền thưởng hoặc kết quả quay.

Mỗi thao tác dùng `BEGIN IMMEDIATE`: trừ vé/tiền, cấp quà, đánh dấu mốc, cập nhật quỹ/lịch sử và lưu biên nhận trong cùng giao dịch. Gửi lại cùng mã/nội dung trả biên nhận cũ, đồng bộ snapshot hiện tại; đổi nội dung cùng mã bị từ chối. Biên nhận chờ được giữ theo tài khoản trong sessionStorage, kể cả đóng bảng/tải lại. UI bỏ phản hồi của phiên hoặc tài khoản cũ.

Kiểm tra chỗ túi và giới hạn ví trước RNG; không cho túi đầy tạo lượt quay lại miễn phí. Lượt 10 yêu cầu đủ chỗ cho mọi loại quà có thể nhận. Mốc nhận quà và mua vé đặt lại 00:00 Việt Nam; quà trưởng thành nhận một lần. Nhiệm vụ chat chỉ tính câu đúng ở kênh Tổng sau kiểm tra quyền chat. Trận xếp hạng chỉ tính kết thúc hợp lệ, không tính bỏ trận; hook lưu theo UUID trận trong transaction kết toán, không mất tiến trình khi lịch sử 20 trận bị cắt.

Không sửa seed nhân vật, không tự phát vé/quà khi đăng nhập và không đổi dữ liệu tài khoản đang chơi. Migration chỉ thêm bảng sự kiện. Bản phát hành có sao lưu code/database, kiểm tra preimage, staging dùng database riêng và hoàn nguyên code nếu health/HTTP verification thất bại.

## Kiểm tra

- 81 Python, gồm 18 kiểm tra giao dịch M831: đồng thời/nhận trùng, retry, tài khoản khác, thiếu tiền/vé, túi đầy/overflow, lỗi commit, đủ 23 trứng, hai trứng trợ thủ, quỹ chung, mốc cấp, chat, kết toán trận và đổi ngày.
- 156 JavaScript, cùng kiểm tra trình duyệt headless bằng tài khoản staging riêng: nhận vé, mua vé, quay 10, 6 trang/23 trứng, 58 mốc, nhận quà, mất phản hồi rồi đóng/mở lại và retry không trừ hai lần.
- 5 viewport: 1440×1000, 1280×800, 1000×600, 844×390, 390×844; không tràn khung hoặc thiếu ảnh; không có page error.
- Kiểm tra trực tiếp consumer với bảng dữ liệu staging: mở trứng/đổi mảnh/tank LV1 và phần thưởng từng mốc đủ điều kiện. Không sử dụng tài khoản production của người dùng để thử giao dịch.
