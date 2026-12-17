# M840 — đối chiếu luật sự kiện với client và bảng của dự án

Build cuối: `bb-original-events-20261217ac` (phần xử lý thưởng phát hành trong `ab`).

Ưu tiên yêu cầu mới: source ActionScript/SWF và bảng cùng dự án. Không gọi dữ liệu Netzone đã chuyển thể là luật máy chủ Bang Bang gốc. Bảng trong dự án cũng có các dòng đã Việt hóa/gia hạn đến 2036; đây không phải bằng chứng có source máy chủ thương mại nguyên bản.

## Các sai lệch đã tái hiện và sửa

- Điểm danh: bỏ chu kỳ `(day-1)%7` và danh sách phần thưởng tự đặt. Dùng đúng `SignInData.getTemplet(month, type, condition)`, 401 dòng `SignInTemplate_table.xml`. Ví dụ 1/12 nhận hộp 2000604, không phải nội dung hộp 2000601.
- Nhận hộp theo `nItemId1`; có nút mở ở lịch và lối vào từ Túi. Mười hộp 2000601–2000607, 2000650–2000652 có consumer cố định theo `ItemPresentTemplate_table.xml`. Không tự mở hoặc thêm phần thưởng ngoài bảng. Hộp thứ bảy và mốc 12/21 chứa đúng trứng Zoro 2003077, không chọn trứng Lửa trại ngẫu nhiên. Bỏ hai Loa nhỏ cộng thêm mỗi ngày của bản chuyển thể.
- Tiền trong hộp dùng enum `COIN_TYPE`: 1 = CASH/Xu Vàng, 2 = GOLDEN/Bạc, 3 = GIFT/Xu Khóa. Sửa ánh xạ trước đây của consumer. Phần xem quà, biên nhận, ví và tồn kho cùng dùng một kế hoạch thưởng.
- Mốc Lửa trại dùng bốn dòng QuestTemplate 7101/7103/7105/7107: 10/25/50/100, thay cho 50/200/500/1000 của Netzone. Kiểm tra cấp và thời gian mở trong cùng giao dịch. Không đổi số lượt đã tiếp lửa hoặc phát thưởng tự động khi cập nhật.
- Quà trưởng thành trước đây bỏ sót `nRewardExp`. Nay lập kế hoạch và ghi EXP cùng tiền/đồ/biên nhận; gửi CHAR_BASIC mới. Cả trang trưởng thành và trang Nhiệm vụ dùng cùng thưởng/điều kiện thời gian/cấp và cùng khóa nhận. Consumer cũng xử lý `nRewardCash`/`iThew` nếu cấu hình có, kèm giới hạn native.

Các biên nhận, ngày và mốc đã nhận giữ nguyên. Yêu cầu gửi lại trả biên nhận cũ và snapshot hiện tại, không cộng lại tiền/đồ/EXP. Thiếu chỗ túi, vượt ví/thể lực hoặc lỗi serialization phải hoàn tác cả thưởng lẫn tiến trình nhận. Không tự bù các phần thưởng đã nhận trong bản cũ.

## Chứng cứ nguồn

- `TankLib.dat`: SHA-256 được ghi trong `server/netzone_meta_catalog.json → signIn.ruleSource`. Trích chọn các lớp, không chạy client Flash trên máy người dùng.
- `model.reward.SignInData`: khóa tháng + loại + điều kiện; `SignInTemplet.nItemId1` là vật phẩm thưởng.
- `control.char.CharTool`: ngày từ NotifySignIn của server, bit ngày đã nhận; các request nhận ngày/mốc riêng.
- `control.currency.CurrencyTool` và `sixcube.protocol.BulkDataEnum.COIN_TYPE`: ý nghĩa loại tiền.
- Các bảng client tĩnh lấy bằng kết nối SQLite chỉ đọc. Snapshot SHA-256 `2dd95e071e3a0cf986a2111a8ef963ca09a347095567cc2cf9370c80a60c43f3`; không xuất account/world hoặc mật khẩu. Trường `_ordinal` không phải luật game.

Bản bảng 401 dòng không có 29/2. Lịch năm nhuận vẫn mở được; riêng ngày thiếu cấu hình không cho nhận và báo rõ, không tự tạo quà thay thế. Không bật thưởng VIP gấp đôi vì phiên bản bảng hiện có không cấu hình `nIsVipDouble`.

## Phần chưa có đủ chứng cứ để nhận là giống máy chủ gốc

- Vòng quay 23 trứng hiện là bản chuyển thể Netzone, dùng vé 3205528 và quỹ Xu Khóa. Các dòng RouletteTemplate loại 13/14 trong dự án dùng vé/phần thưởng khác, nên không áp xác suất của sự kiện khác vào vòng quay này. Xác suất và giới hạn riêng vẫn được công bố là luật local.
- Sáu ô Cửa hàng thần bí là sự kiện MysteriousStore. MysticalShopTemplate 26 dòng là cửa hàng tank/skin đề cử khác; không thay nhầm cơ chế hai cửa hàng. Pool luân phiên và tồn kho của sáu ô chưa có source máy chủ gốc để chứng minh.
- Lửa trại: mốc/gói thưởng theo bảng dự án; đặt lại hàng ngày và cách chọn trứng vẫn là chính sách chuyển thể, không được chứng minh chỉ từ BonfireModel.
- Kiểm tra 146 công thức đang mở: 135 ID khớp toàn bộ trường số với ItemConvertTemplate trong dự án; 11 ID chỉ có ở Netzone. Không tự biến mọi dòng trong bảng 495 công thức thành giao dịch khả dụng khi chưa có consumer phù hợp.
- BangBang_Offline được tải trước đó có các consumer HTML5 cho kỹ năng và skin; không cung cấp source máy chủ sự kiện thương mại. Đăng nhập game Netzone hiện cần Cloudflare xác minh thủ công. Không vượt xác minh hoặc sử dụng trình duyệt/tài khoản production của người dùng.

## Kiểm tra và phát hành

Regression đi qua `perform` và planner/commit thật: sai ngày 1/12, enum tiền, trứng cố định, mọi ngày có cấu hình của 12 tháng, ngày thiếu cấu hình, đầy túi, biên nhận, mốc Lửa trại và EXP trưởng thành. Các phép thử đi đỏ trên bản trước sửa, rồi qua sau sửa.

Kiểm tra staging bằng tài khoản QA/database riêng; kiểm tra production công khai không đăng nhập tài khoản người dùng. Phát hành có guard hash trước/sau, gzip, sao lưu SQLite/code, health và hoàn nguyên code khi health lỗi. Kết quả chi tiết trong artifacts của phiên làm việc.

Bộ kiểm tra local: **133 Python, 179 JavaScript**, không lỗi.

Staging đã qua cả 12 tháng, cả 10 hộp với template/consumer thật, EXP với CHAR_BASIC thật và nhận qua hai API dùng chung biên nhận; ngưỡng Lửa trại 9→10. Trình duyệt headless QA đã nhận/mở quà, tải lại giữ đúng số dư, bốn viewport, không lỗi JS/asset. Production đã phát hành 9 file, có bản sao SQLite/code và health tốt; 5 file frontend công khai xác minh SHA-256.

Bản giao diện cuối `ac`: nút mở hộp nằm trong hàng tiêu đề lịch, không đè lên các rương mốc. Có kiểm tra vị trí so với nhãn tháng, thao tác nhận/mở thật và cả bốn viewport. Cập nhật nóng 2 file, không khởi động lại game; frontend công khai xác minh SHA-256 và health tốt.
