# Vòng quay may mắn và Mua chung đã chơi được

Bản `bb-source-events-20261219h`. Vào **Đấu trường → Event → Vòng Quay May Mắn**
hoặc **Cloud Purchase / Mua Chung → Đi đến sự kiện**. Hai bảng cũng có nút chuyển
qua lại. Đây là hai kỳ thử nghiệm chơi thật, có điều kiện và cấu hình riêng
hiển thị trong giao diện, không phải tuyên bố đã khôi phục mọi luật máy chủ gốc.

Bản `bb-source-extras-20261219i` đã bổ sung **thưởng BXH ngày và dùng hai đạo cụ**;
xem [luật nguồn, phần cấu hình riêng và cách dùng](ROULETTE_RANK_AND_TOOLS.md).

## Vòng quay riêng, loại 14

- Nhận 1 vé đăng nhập/ngày, cấp 1–99 theo Quest 27010; không tự phát lại khi reload.
- Mua vé, quay 1/10 lượt, nhận quà thật, mở trứng, xem lịch sử và BXH lượt quay.
- Giữ đủ 12 ô RouletteTemplate loại 14 và trọng số nguồn, tổng 10.000.000.
- Gói 188/8888 Xu Khóa, Heo đất và Túi Hồng Ngọc được mở thẳng theo ItemPresent,
  không phát gói chưa có consumer để người chơi phải tìm cách dùng tiếp.
- Tank Thủy Tinh chưa sở hữu được cấp vĩnh viễn LV1. Mở được Trứng Thủy Tinh và
  Trứng Phượng Hoàng Lửa; trợ thủ nhận được có thuộc tính native đúng template.
- Vé kỳ này lưu trong sổ riêng trên máy chủ, không sửa/xóa/tiêu thụ vé 2600054
  cũ trong kho đang có hạn 2016. Vé này cũng tách biệt với vòng quay 23 trứng.

### Cấu hình riêng phải đọc trước khi dùng vé

| Phần | Chính sách kỳ thử nghiệm |
| --- | --- |
| Kỳ | Từ 18/12/2026 00:00 đến trước 18/01/2027 00:00, giờ Việt Nam |
| Giá mua vé | 100 Xu Vàng/vé, tối đa 20 vé mua/ngày; vé chưa dùng hết hạn cuối kỳ |
| Ô 146 / trường nGetUseCount=10 | Không tham gia 9 lượt đầu; từ lượt 10 tham gia theo trọng số 1000. Không phải cứ 10 lượt là bảo đảm trúng |
| Xác suất trước lượt 10 | Trọng số ô 146 bằng 0; chuẩn hóa các ô còn lại theo tổng 9.999.000 |
| Xác suất từ lượt 10 | Trọng số đầy đủ, ví dụ ô 146 là 0,01%; ô gói 8888 là 0,03% |
| Tank Thủy Tinh trùng | Đổi thành 5 Mảnh Thủy Tinh, không nhân bản tank |
| Trứng Thủy Tinh | 90% nhận đều 1–5 mảnh; 5% tank (trùng đổi 5 mảnh); 5% chọn đều một phần vật liệu như mô tả hiện có |
| Trứng Phượng Hoàng Lửa | 5% trợ thủ 4441008; 95% chọn đều 1 Lõi I, 1 Siêu Năng II hoặc 1 dung dịch No.2 |
| BXH | Bản i có thưởng theo ngày; xem hướng dẫn BXH liên kết ở trên |

Tỷ lệ ô thường lấy từ bảng có sẵn. Ý nghĩa đầy đủ của nGetUseCount trên máy
chủ thương mại, giá vé và xác suất mở trứng chưa tìm được trong source; cách
áp dụng ở trên là chính sách riêng được ghi rõ khi mở bảng và xác nhận mua.

Trước khi dùng RNG, máy chủ kiểm tra đủ túi/ví cho mọi phần thưởng có thể nhận,
kể cả 10 lượt và tank trùng. Hỏng bước đồng bộ hoặc tràn ví thì giữ nguyên vé,
vật phẩm, lượt quay và giao dịch; không cho dùng túi đầy để quay lại phần thưởng.

## Mua chung

1. Xem đợt đang mở và chọn một trong 4 bộ quà bảo đảm.
2. Chọn số suất, xem tổng Xu Vàng và danh sách quà trước khi xác nhận.
3. Quà bảo đảm vào túi ngay khi trừ tiền. Lưu vị trí từng suất đã mua trong đợt.
4. Đủ 10 suất thì mở thưởng ngay. Nếu hết 60 phút trước khi đủ suất, máy chủ
   vẫn chọn trong 10 vị trí; chọn vị trí chưa bán thì không có người trúng.
5. Người trúng nhận giải qua Hòm thư. Hòm thư đầy thì giữ nguyên người trúng
   và giải đã chốt; tự gửi lại sau khi hòm thư có chỗ. Không quay lại người khác.

Phần xác minh từ source: RuleDescription 11; giới hạn mô tả 20 phần/ngày;
MathScript 502 giá số học 100; MathScript 503 gói 3206016; MathScript 501 dẫn
đến các hộp 3206019–3206022; nội dung mỗi hộp từ ItemPresent. Controller
CloudShopUtil xác nhận thời hạn theo phút và giải theo TankActParam.

Phần riêng của kỳ thử nghiệm: trả **100 Xu Vàng/suất**, **10 suất/đợt**,
**60 phút**, người mua tự chọn bộ quà, chọn đều trong 10 vị trí và giải chính
**100 Phiếu skin Tank**. Chưa có cấu hình gốc cho szParam1/2/3 và cách chọn người
trúng nên không tự nhận đây là giải tank 5 sao đúng máy chủ gốc.

**Không hoàn Xu Vàng nếu đợt kết thúc mà không có người trúng.** Quà bảo đảm đã
nhận vẫn giữ. Luật này hiện trước bước xác nhận thanh toán.

Mỗi bộ quà bảo đảm có 1 mảnh tank tương ứng, 2 Vé Siêu Quay, 500 Tinh thể năng
lượng và 5 Quả cầu thần bí theo ItemPresent. Đặc biệt, hộp 3206021 trỏ đến vật
phẩm 2003268 (Mảnh Anh Hùng Vương); không đổi thành mảnh Gia Cát chỉ vì tên hộp.
**Bản i đã mở sử dụng Vé Siêu Quay và Quả cầu thần bí**, qua tab Dùng đạo cụ
hoặc nút Sử dụng trong Túi. Vé Siêu Quay yêu cầu cấp 20; xem bảng thưởng và
cấu hình riêng của từng loại trước khi xác nhận.

## Giao dịch, khôi phục và kiểm thử

Các API `/api/source-campaigns/status` và `/api/source-campaigns/action` lấy
nhân vật từ phiên đăng nhập. Không nhận giá, phần thưởng, thời gian hay ID người
nhận từ client. Mỗi thao tác có operationId, lưu cùng giao dịch SQLite. Gửi lại
đúng thao tác trả cùng biên nhận; đổi nội dung bị từ chối. Mua ở đợt đã đóng,
vượt số suất/cấp/ví/ngày hoặc đang trong trận không trừ tiền.

Kết quả Mua chung, phần thưởng đã hứa và hàng đợi gửi thư lưu bền vững. Luồng
bảo trì mỗi 15 giây xử lý hết giờ và thư còn giữ, kể cả không có người mở bảng.
Đợt không ai mua không tạo kết quả giả. Hàng đợi luân phiên thử lại các hòm thư
bị đầy để một nhóm hòm thư đầy không chặn giải của người khác.

- Toàn bộ Python: 164 ca, không thất bại, 1 bỏ qua do fixture native không có
  trên máy local. Trong đó 9 ca kiểm tra riêng hai sự kiện.
- JavaScript: 264 ca đạt, gồm phân loại 23/9/14 sự kiện và giới hạn số lượng.
- Trình duyệt staging: nhận vé, mua vé, quay 10 lượt, mua đủ đợt, gửi và nhận
  giải chính qua Hòm thư native; gửi lại không trùng, reload giữ trạng thái;
  API yêu cầu đăng nhập, cửa sổ 390 px, không có lỗi JavaScript.
- Bản sao database staging riêng: ép kiểm thử đủ 12 ô trên metadata thật,
  trợ thủ Phượng Hoàng có thuộc tính native, trứng Thủy Tinh ra mảnh thật,
  tank chưa sở hữu được cấp đúng LV1. Không sửa database người chơi.

Các bảng mới: `bb_r14_bank`, `bb_r14_daily`, `bb_r14_spins`, `bb_cloud_rounds`,
`bb_cloud_orders`. Không sửa dữ liệu/vé gốc hay thay đổi luật của vòng quay 23
trứng, Quỹ đầu tư hoặc các chế độ trận đã có.

Danh sách 14 mục còn khóa: [báo cáo tổng](EVENTS_REMAINING_AUDIT.md).

[Nguồn và hash đối chiếu](evidence/SOURCE_CAMPAIGNS_PROVENANCE.json) ·
[Kết quả phát hành](evidence/SOURCE_CAMPAIGNS_VALIDATION.json).
Bản công khai đã đối chiếu bốn file client, kiểm tra nhận vé/quay thật,
chống nhận trùng và reload. Chỉ xem dữ liệu Mua chung công khai; luồng mua đủ
đợt và nhận giải được kiểm thử ở staging để không tranh suất với người chơi.
