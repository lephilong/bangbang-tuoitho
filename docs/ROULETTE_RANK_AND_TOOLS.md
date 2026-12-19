# Thưởng BXH và sử dụng Vé Siêu Quay, Quả cầu thần bí

Bản `bb-source-extras-20261219i` bổ sung giao dịch thật, không chỉ xem trước quà.
Vào **Đấu trường → Event → Vòng Quay May Mắn → Thưởng BXH / Dùng đạo cụ**.
Cũng có thể vào **Túi → chọn Vé Siêu Quay hoặc Quả cầu → Sử dụng đạo cụ vòng quay**.

## BXH ngày có thưởng

Giao diện gốc RouletteRankRewardFrame xác nhận bốn nhóm **1, 2, 3–5, 6–10**.
LuckRouletteView tham chiếu các gói 2004461–2004464; snapshot ItemTemplate và
ItemPresent hiện có không chứa các gói này, nên chưa xác minh được quà gốc.

Kỳ hiện tại dùng cấu hình riêng được công bố trong giao diện:

| Hạng ngày | Quà riêng |
| --- | --- |
| 1 | 100 Phiếu skin Tank |
| 2 | 70 Phiếu skin Tank |
| 3–5 | 40 Phiếu skin Tank/người |
| 6–10 | 20 Phiếu skin Tank/người |

- Chốt **00:00 giờ Việt Nam**; cần có ít nhất một lượt loại 14 hoàn tất trong ngày.
- Cùng số lượt thì người đạt số đó trước xếp trên, căn cứ ID giao dịch cuối.
- Chỉ đếm ledger `bb_r14_spins`. Mua vé, dùng Vé Siêu Quay hoặc Quả cầu không
  cộng điểm. Không dựa vào tổng hiển thị/client hoặc giá trị có thể gửi lên.
- Xét cả các ngày đã có lượt từ 18/12/2026; mỗi ngày/nhân vật chỉ nhận một giải.
- Quà gửi Hòm thư tự động. Hòm thư đầy hoặc tài khoản tạm xóa thì giữ kết quả
  và quà đã chốt để thử gửi lại, không chuyển giải cho người khác.
- Ngày đã chốt không bị tính lại khi khởi động lại dịch vụ hay đổi cấu hình.
  Thay đổi quà sau này cũng không thay phần thưởng đã chốt đang chờ gửi.

Lịch ngày, điều kiện tối thiểu, phá hòa và lượng quà là **cấu hình riêng**, không
được mô tả là luật thưởng máy chủ thương mại gốc. Bản j đã bổ sung [BXH tổng kỳ](VIP_AND_WELFARE.md) độc lập với giải ngày.

## Vé Siêu Quay 8000245

Mô tả ItemTemplate ghi dùng từ cấp 20. Không có RouletteTemplate gắn với
8000245 trong 97 dòng snapshot, nên bảng 8 ô hiện tại là **cấu hình riêng**:

| Quà | Xác suất |
| --- | --- |
| 5 Tinh thể Ánh Trăng | 25% |
| 5 Tinh thể Mặt Trời | 20% |
| 10 Phiếu skin Tank | 15% |
| 100 Tinh thể năng lượng | 20% |
| 2 Siêu Năng II | 10% |
| 2 Lõi Vạn Năng I | 5% |
| 1 Chip EXP trợ thủ No.5 | 4,9% |
| Gói 8.888 Xu Khóa, mở thẳng thành tiền | 0,1% |

Dùng 1/10 vé trừ đúng 1/10 vật phẩm thật từ túi. Giao diện hiện số dùng được,
cấp yêu cầu, toàn bộ bảng xác suất và hộp xác nhận trước khi tiêu thụ.

## Quả cầu thần bí 2600004

ROULETTE_TYPE xác nhận loại 1 là vòng ngoài, loại 2 là vòng trong. ItemTool mở
GamblingWindow khi dùng loại đạo cụ này; GamblingWindow có chế độ hai vòng do
`GameDefine.isShowDoubleDial` điều khiển và thông báo hai kết quả OutId/InId.

- Giữ nguyên 10 ô loại 1 và 5 ô loại 2, trọng số mỗi vòng tổng 10.000.000.
- Kỳ này bật hai vòng: **1 quả nhận 1 ô ngoài và 1 ô trong**, rút độc lập.
  Bật hai vòng và giả định độc lập là cấu hình riêng vì thiếu cờ/cách tính máy chủ.
- Các gói tiền được mở theo ItemPresent: 2004504 → 1000 Xu Khóa;
  2004004 → 1000 Bạc; Heo đất → 10.000 Bạc.
- Ô Đá Thô 3000153 được mở ngay thành 1 Tinh thể Ánh Trăng hoặc 1 Tinh thể
  Mặt Trời với tỷ lệ 50/50 riêng. Nguồn mô tả có hai loại này nhưng không đủ
  bảng rơi để xác minh tỷ lệ và lượng gốc.
- “Dùng 10 quả” là 10 lượt thường. Bản j đã bổ sung [vòng VIP loại 3](VIP_AND_WELFARE.md), dùng 10 quả/lượt và cần VIP 3 còn hạn.

Hai đạo cụ lấy từ túi thật, không thay bằng vé lưu riêng của kỳ loại 14. Đạo cụ
còn trong túi vẫn sử dụng được sau khi kỳ thử nghiệm kết thúc. Chỉ dùng ở sảnh;
các instance có thời hạn chưa thuộc consumer này được giữ nguyên.

## Giao dịch và kiểm thử

API hiện có `/api/source-campaigns/action` thêm `tool_spin`, chỉ nhận itemId
8000245/2600004 và số lượt 1/10. Kiểm tra cấp, tồn kho, ví/túi của mọi kết quả
trước khi dùng RNG. Tiêu thụ, thưởng, lịch sử và biên nhận nằm cùng transaction.
Gửi lại operationId cũ không trừ thêm; lỗi đồng bộ/tràn ví/túi đầy giữ nguyên đồ.

BXH đóng ngày và tạo giải trong transaction; hàng đợi thư bền vững, có chống
trùng và luân phiên thử lại các người nhận bị đầy hòm thư. Luồng bảo trì 15 giây
vẫn chạy khi không ai mở bảng. Ngày của một lượt quay cố định theo thời điểm
máy chủ đã dùng để xác thực giao dịch; không đọc lại đồng hồ khi ghi ledger.

Đã kiểm thử bảy nhóm mới: cấp và tiêu thụ/10 lượt/retry, đủ các vòng source,
túi đầy trước RNG và rollback, dùng sau cuối kỳ, các nhóm hạng/phá hòa/đồng thời/
nhận thư thật, hòm thư đầy và giữ nguyên giải, giao dịch sát nửa đêm.
Toàn bộ Python: 171 kiểm tra, không lỗi, 1 bỏ qua do fixture native thiếu ở local.
JavaScript: 264 kiểm tra đạt. Kiểm tra cơ chế trên metadata thật dùng database
sao chép riêng; không thay đồng hồ hoặc cấp thưởng thử vào database người chơi.

Các mục còn khóa khác được ghi trong [báo cáo tổng](EVENTS_REMAINING_AUDIT.md).

## Xác nhận bản công khai

Website đã chạy build `bb-source-extras-20261219i`; đối chiếu SHA-256 bốn tệp
client qua HTTPS đều khớp bản phát hành. Tài khoản kiểm thử mới mở được bốn
nhóm thưởng và cả hai đạo cụ; không có vật phẩm thì nút dùng bị khóa. Không
phát sinh lượt quay hoặc mua phần Mua chung thử trên database người chơi.
Kiểm tra chỉ đọc sau triển khai ghi nhận một ngày BXH đã chốt, một giải và
một thư thưởng đã gửi. Thử tiêu thụ và nhận quà đầy đủ thực hiện trên staging
và bản sao database riêng. Không ghi nhận lỗi JavaScript trong các luồng này.

Kết quả chi tiết: [validation](evidence/ROULETTE_EXTRAS_VALIDATION.json).
