# Quỹ đầu tư đã chơi được — bb-finance-20261219g

Vào **Đấu trường → Event → Quỹ Đầu Tư → Đi đến sự kiện**. Nhân vật cấp 16
trở lên có thể mua và nhận quà thật. Đây là kỳ thử nghiệm của máy chủ này,
không phải tuyên bố đã khôi phục toàn bộ luật máy chủ Bang Bang thương mại.

## Luồng hoạt động

1. Xem thể lệ và lịch, bấm **Mua quỹ · 100 Xu Vàng**, xác nhận giá trước khi mua.
2. Máy chủ trừ đúng 100 Xu Vàng, ghi giao dịch một lần cho nhân vật trong kỳ.
3. Nhận 20 Xu Khóa ngày 1. Các ngày 2–7 nhận 10 Xu Khóa/ngày, tổng 80 Xu Khóa.
4. Qua 00:00 giờ Việt Nam là ngày lịch tiếp theo; không cần chờ đủ 24 giờ.
5. Có thể nhận bù những ngày đã đến hạn, theo thứ tự bất kỳ, trước hạn cuối.
6. Tải lại trang hoặc đăng nhập lại vẫn giữ trạng thái mua và các ngày đã nhận.

Chỉ mua/nhận ở sảnh. Yêu cầu đồng thời được tuần tự hóa trong transaction
SQLite. Mua, trừ tiền, nhận quà, ghi ngày đã nhận và biên nhận được commit cùng
giao dịch. Gửi lại đúng operationId trả lại biên nhận cũ, không trừ/phát thêm.
Ví vượt giới hạn hoặc lỗi tạo gói đồng bộ làm rollback toàn bộ thao tác.
Điều kiện và số dư dùng nhân vật đã xác thực, không lấy số tiền hoặc tiến độ
từ payload của trình duyệt.

## Theo source và cấu hình thử nghiệm

| Phần | Nguồn / trạng thái |
| --- | --- |
| Giá số học 100, cấp tối thiểu 16 | MathScriptTemplate 93 PRICE2/MINLV |
| 7 dòng quà 20/10/10/10/10/10/10 | FundTemplate loại 1; không dùng quỹ trưởng thành loại 0 |
| Ngày lịch và quà các ngày trước chưa nhận | FundUtil.getDay, isHaveReward, getAllTemplate |
| Thanh toán Xu Vàng, trả Xu Khóa | Cấu hình thử nghiệm được công bố trong giao diện; chưa xác minh currency của giao dịch gốc |
| Mở mua 18/12/2026 00:00 đến trước 18/01/2027 00:00 | Lịch riêng của máy chủ, giờ Việt Nam |
| Hạn nhận trước 25/01/2027 00:00 | Lịch riêng; bảo đảm người mua cuối kỳ vẫn đủ 7 ngày |
| Mỗi nhân vật mua một lần trong kỳ | Chính sách thử nghiệm, lưu theo campaignId và profileId |

Giá và lịch không thể bị sửa bằng request. Điều khoản quà/hạn được chụp tại
lúc mua; thay đổi file cấu hình không thay đổi quà đã hứa của lượt mua hiện có.
Kỳ hiện tại là `finance-source-test-v1`; chưa thêm cơ chế tự tái mở kỳ mới.

File triển khai:

- `server/finance_fund.py`, `server/finance_fund_catalog.json`: trạng thái, mua,
  nhận quà, biên nhận và cấu hình kỳ.
- `/api/finance-fund/status` và `/api/finance-fund/action`: yêu cầu đăng nhập;
  không nhận username/profile/giá/phần thưởng do client chỉ định.
- `www/html5/m835_finance.js`: xác nhận mua, số dư, 7 ngày, kiểm tra giao dịch
  chưa có phản hồi; dùng session/generation guard và lưu pending theo tài khoản.

## Rà module gốc thêm trong đợt này

Đã trích `asBasic.control.data.DecryptTool` từ TankLib.dat. Tài nguyên có header
`20 1e 20 00` được sắp xếp lại ba đoạn theo byte thứ năm để nạp thành SWF; không
phải thiếu module giải mã. Giải đóng gói được ActUI và GameUILayer, rà 34 module
khác nhau từ cây source BangBang_Offline đã lưu.

ActUI đã xuất thêm 641 script, gồm LuckRouletteView, LuckRouletteProxy và
SlotRewardProxy. Các controller này xác nhận luồng nhận nhiệm vụ đăng nhập,
quay 1/10 lượt, mua nhanh vé và trang xếp hạng, nhưng vẫn giao việc tính kết quả
cho máy chủ. Chưa tìm được cách áp dụng nGetUseCount của ô hiếm, cấu hình hết
hạn vé và định lượng thưởng xếp hạng đầy đủ; không mở quay bằng một thuật toán
tự đoán rồi gọi là source gốc.

GameUILayer và main2ed chỉ tìm được lệnh mở cửa sổ Fund/Cloud, không đủ controller
mua/nhận quỹ để xác nhận loại tiền gốc. Vì vậy phần này được ghi rõ là chính sách
thử nghiệm, không giấu trong mô tả chung là “chuẩn gốc”.

## Kiểm thử

- Bảy kiểm tra quỹ, gồm đối chiếu bảng nguồn và giao dịch: mua/nhận thật; ngày mới và nhận bù; đồng thời;
  tài khoản khác nhau; điều kiện cấp/ví/sảnh/kỳ; payload sai; hạn loại trừ;
  rollback và tràn ví; giữ điều khoản lúc mua.
- Toàn bộ Python: 154 kiểm tra, không thất bại, 1 bỏ qua do thành phần native
  không có trên môi trường local.
- JavaScript: 262 kiểm tra đạt, bao gồm route quỹ chỉ mở từ cấp 16 và phân loại
  Trung tâm sự kiện còn 16 mục khóa, 7 mục có chức năng.
- Trình duyệt staging: mua trừ 100 Xu Vàng, nhận 20 Xu Khóa, gửi lại cả hai giao
  dịch không nhân bản, reload giữ trạng thái; 401 khi không đăng nhập; payload
  sửa giá bị từ chối; cửa sổ 390 px; không có lỗi JavaScript.
- Website công khai đã kiểm tra lại toàn bộ luồng trên bằng tài khoản QA riêng;
  bốn file client khớp SHA-256 bản phát hành. [Bằng chứng](evidence/FINANCE_FUND_VALIDATION.json).
- Phát hành lúc không có kết nối người chơi, có sao lưu code/database; khởi động
  lại dịch vụ và kiểm tra health thành công.

Các sự kiện còn khóa được theo dõi trong [báo cáo tổng](EVENTS_REMAINING_AUDIT.md).
