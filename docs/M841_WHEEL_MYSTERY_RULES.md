# M841 — vòng quay và cửa hàng thần bí

Build `bb-event-rules-20261217ad`.

## Đối chiếu source

Đã đọc `model.act.RouletteData`, `RouletteTemplate`, `RouletteAwardModel` từ TankLib của dự án. RouletteData chọn bảng theo `nNeedItemId`/`nType`, phân biệt vé mua `nBuyItemID`, vật phẩm/count và `nSpecialType`. Client không đọc `nDropRate` vào RouletteTemplate. Bảng tĩnh dự án có 97 dòng RouletteTemplate; các dòng loại 13 dùng vé 2003170, loại 14 dùng 2600054. Vòng 23 trứng chuyển thể hiện dùng 3205528: không có khóa vé tương ứng trong bảng này. Không lấy xác suất hoặc luật bảo đảm của sự kiện khác gán vào vòng hiện tại.

Đã kiểm tra lại [BangBang_Offline](https://github.com/VuongGiaKayn98/BangBang_Offline): danh sách file server và các entrypoint app.py, sixcube_server.py, html5_bridge.py, capi.py tải từ main. Không tìm thấy handler/rule roulette, mystery, mysterious, lucky, slotmachine trong các entrypoint này. Đây chưa phải source luật sự kiện máy chủ thương mại. Các file tải lưu trong thư mục work của phiên, không ghi đè mã dự án.

`model.mystical.MysticalShopModel` nhận tank đề cử và thời điểm kết thúc từ server. MysticalShopTemplate 26 dòng là cửa hàng tank/skin đề cử, khác MysteriousStore sáu ô. Client Netzone đã lưu cho MysteriousStore nhận `period`, `next`, `now`, `slots`, `price`, `left`, `bought` từ server; client không quyết định pool hoặc chu kỳ. Vì vậy vẫn giữ cấu hình chuyển thể hiện tại, không gọi pool/giá/giới hạn này là luật máy chủ gốc.

## Các lỗi đã tái hiện và sửa

- API trước đây công bố xác suất theo `weight`, nhưng `_spin` luôn chọn đều `randbelow(12)`. Nay chọn theo tổng trọng số nguyên và khoảng cộng dồn; trọng số 0 không được chọn. Kiểm tra 12 ô, thứ tự slot, kiểu số, trọng số không âm và tổng hợp lệ trước RNG/ghi dữ liệu. Cấu hình lỗi giữ vé/quỹ/biên nhận nguyên trạng.
- Quy tắc và tooltip từng ô hiển thị phần trăm thực tế từ API, bỏ chữ 1/12 cố định. Cấu hình production hiện vẫn 12 trọng số bằng 1, nên xác suất thực tế không bị thay đổi trong bản này. Không tự thêm bảo đảm hoặc đổi quỹ/giá vé.
- Cửa hàng trước đây chỉ tự tải một lần cho mỗi kỳ. Nếu lần tải đầu lúc hết giờ thất bại, nó giữ kỳ cũ mãi đến khi người chơi bấm làm mới. Nay thử lại tối đa mỗi 5 giây khi hết kỳ, không tạo GET chồng lên yêu cầu đang tải hoặc giao dịch đang thực hiện; không tự thử mua hàng.
- Kiểm tra mọi nhánh có thể chọn trước khi quay vẫn giữ nguyên; nhánh trọng số 0 được bỏ khỏi phép kiểm tra sức chứa. Không dùng RNG trước kiểm tra, không trừ vé khi không thể nhận thưởng.

## Kiểm tra

Hai regression Python và một JavaScript đi đỏ trên bản trước sửa, qua sau sửa. Bộ tổng thể: 135 Python, 180 JavaScript, không lỗi. Staging dùng QA/database riêng: cố ý cho lần tải tại ranh giới kỳ trả 503 rồi xác nhận tải lại thành công; mua hàng bằng UI kiểm tra đúng tiền/trạng thái đã mua; mua vé gửi lại cùng operationId không trừ hai lần; quay thật trừ một vé, tổng xác suất bằng 1; bốn viewport, không lỗi JS/asset. Không dùng tài khoản production của người dùng.

## Giới hạn còn lại

Chưa có luật máy chủ gốc khớp vé 3205528 cho xác suất, quỹ tích lũy, bảo đảm; chưa có nguồn pool/giá/lịch luân phiên của MysteriousStore. Bản này sửa lỗi xử lý và độ tin cậy theo hợp đồng dữ liệu đã xác minh, không tuyên bố đã hoàn thiện toàn bộ luật Bang Bang gốc.

Đã phát hành 4 file có guard preimage và sao lưu SQLite/code. Domain công khai xác minh hash của 3 file frontend, build mới và health tốt; màn hình đăng nhập được kiểm tra bằng trình duyệt headless ẩn danh. Staging tạm đã dừng.
