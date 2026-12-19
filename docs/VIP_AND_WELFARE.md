# Vòng VIP, BXH tổng kỳ và ba sự kiện quà

Bản `bb-vip-welfare-20261219j` tiếp nối bản i. Trung tâm Event có 23 mục:
**12 mục có handler chơi/nhận thưởng thật, 11 mục thi đấu còn khóa**.
Đây là bản triển khai theo bằng chứng client đang có và luật riêng được công bố;
không phải khẳng định đã phục hồi máy chủ thương mại Netzone.

## Vòng VIP

Vào Event → Vòng Quay May Mắn → Dùng đạo cụ → Quả cầu thần bí → VIP.
GamblingWindow xác nhận **VIP ≥ 3 còn hạn, 10 Quả cầu/lượt, loại 3, một ô ngoài**.
Chế độ này không nhận ô trong và không nhân lượng quà lên 10. Nút 10 lượt dùng
100 Quả cầu, có xác nhận trước khi trừ. Cả mười ô, trọng số tổng 10.000.000 và
số lượng được giữ theo RouletteTemplate. Điều kiện VIP lấy điểm và thời hạn
VIP thực của nhân vật như giao diện VIP; không lấy huy hiệu VIP trong phòng,
cũng không lấy cấp VIP ở API phúc lợi cũ làm bằng chứng đăng ký còn hạn.

Gói 2002053 mở thành 5.888 Xu Khóa, gói 2004154 mở thành 500 Phiếu skin theo
ItemPresent. Các vật liệu nhận vào túi. Trứng vàng 2005022, trứng truyện tranh
2003004, Nguyên bảo 2004155 và lệnh bài 2700003 nhận nguyên vật phẩm; bản này
**chưa bổ sung cách dùng/mở** chúng. Snapshot thiếu các bộ ngẫu nhiên 16010124,
16010125, 16010004, nên không tự thay bằng vật phẩm hoặc xác suất khác.
Không cộng điểm cho BXH loại 14. Lịch sử vòng thường/VIP tách riêng.

## BXH tổng kỳ

Vào Vòng Quay May Mắn → Thưởng BXH, kéo đến BXH tổng kỳ.
Kỳ đang có từ **18/12/2026 00:00 đến 18/01/2027 00:00 giờ Việt Nam**.
Tính mọi lượt loại 14 hoàn tất trong khoảng đầu bao gồm/cuối không bao gồm;
ít nhất một lượt. Đồng lượt ưu tiên người đạt số đó trước, theo ID giao dịch.

| Nhóm hạng nguồn | Phiếu skin Tank tổng kỳ, cấu hình riêng |
| --- | --- |
| 1 | 500 |
| 2 | 350 |
| 3–5 | 200/người |
| 6–10 | 100/người |

Source chỉ xác nhận nhóm hạng và mã gói 2004461–2004464, không có nội dung gói.
Lượng quà, cách phá hòa và cách dùng toàn kỳ trên là **cấu hình riêng**.
Giải này độc lập với giải ngày. Luật và hạn được lưu cố định từ khi triển khai;
đến cuối kỳ, lưu thứ hạng/điểm mọi người và quà top 10 trong cùng transaction.
Quà gửi Hòm thư một lần; đầy thư thì giữ đúng người/quà để gửi lại.
Khởi động lại, đổi cấu hình hoặc ghi thay đổi ledger sau khi chốt không xét lại.

## Các sự kiện vừa mở bằng cấu hình riêng

Nguồn có controller/entry point cho ba mục dưới, nhưng thiếu bảng lịch/quà.
Toàn bộ lịch, ngưỡng và lượng quà sau là luật thử nghiệm riêng, hiển thị trên UI:

- **Online Cao Điểm (99016):** 19:30, 20:00, 20:30, 21:00, 21:30 mỗi ngày VN.
  Cần đang kết nối game khi qua mốc; mỗi đợt nhận 5 Tinh thể Ánh Trăng.
- **Thưởng Online Toàn Server (99042):** thời gian kết nối cộng theo ngày VN,
  5 phút → 20 Mảnh Sắt, 15 phút → 30 Topaz, 30 phút → 5 Phiếu skin Tank.
  Tên vật phẩm thực tế trong giao diện được lấy theo catalog của máy chủ.
- **Tri Ân Người Chơi Quay Lại (99007):** vắng ít nhất 14 ngày từ lần ghi nhận
  kết nối cuối, mở cửa sổ 7 × 24 giờ. Chào mừng → 20 Phiếu skin; đăng nhập mỗi
  ngày lịch → 5 Tinh thể Ánh Trăng; thắng 1 trận xếp hạng hoàn tất trong ngày
  → 5 Tinh thể Mặt Trời. Bỏ cuộc/trận chưa quyết toán không tính. Mỗi đợt chỉ
  có một quà chào mừng; mỗi ngày chỉ có một quà đăng nhập và một quà thắng.

Chỉ bắt đầu theo dõi từ bản j: **lần đầu thấy nhân vật là mốc theo dõi**, không
suy ra vắng mặt từ ngày tạo tài khoản. Chưa thể xác minh thời gian vắng trước
triển khai. Không tạo quà chào mừng cho mọi tài khoản cũ ngay khi nâng cấp.

Máy chủ quan sát các kết nối GATE khoảng 15 giây/lần; các quan sát cách nhau
quá 30 giây không cộng khoảng trống. HTTP request riêng lẻ và thời gian client
gửi không tạo tiến độ. Đây là cách đo xấp xỉ theo nhịp quan sát, không phải đo
chính xác từng mili giây; ngắt nối rất ngắn giữa hai lần quan sát có thể không
được phân biệt. Không bù quà cao điểm offline hoặc thời gian máy chủ ngừng.
Qua ngày đặt lại bộ đếm online, nhưng quà đã ghi đủ điều kiện giữ để nhận sau.
Phải về sảnh và bấm Nhận quà; giao dịch lỗi hoặc gửi lại không mất/trùng quà.

## Phạm vi kiểm chứng

[Trích nguồn và hash](evidence/VIP_AND_WELFARE_SOURCE.json) ghi mười dòng VIP,
hai gói cố định và các bảng còn thiếu. [Kết quả kiểm tra](evidence/VIP_AND_WELFARE_VALIDATION.json)
ghi riêng unit test, trình duyệt, bản sao dữ liệu và trạng thái phát hành.

11 mục còn khóa: Đấu đội (1), Siêu giải đấu (2), Giải đấu vui vẻ (3,5),
Tăng rơi PvP (4,6,7), Hỏa lực (401,402), Bóng lửa (403,404).
Chưa có đủ luật xếp cặp/điểm/rơi/hệ số và phần thưởng trận; không mở lại phòng
PvP thường dưới tên sự kiện rồi coi là đã triển khai luật gốc.

## Trạng thái phát hành tại lần ghi báo cáo

Mã runtime `fdfbc2b` đã đẩy cả master và codex/lobby-hud-reference.
Website đang chờ hết hai kết nối native. Đã xác nhận tiến trình phát hành
chờ trên máy chủ: cần ba lần kiểm tra không kết nối, cách nhau 15 giây, mới
kiểm tra lại hash, sao lưu mã/database, khởi động lại và kiểm tra health/origin.
Nếu mã live hoặc staging đã khác bản được duyệt thì dừng, không ghi đè.
Nếu triển khai lỗi thì khôi phục mã cũ. Hàng chờ hết hạn sau 24 giờ nếu không
có lúc rảnh; không ngắt người chơi để ép triển khai. Sau khi triển khai có
kiểm tra hash bốn tệp qua tên miền công khai. Chưa đánh dấu website đã nâng
cấp hoặc xác minh công khai trong báo cáo này.

Bổ sung ở bản k: hàng chờ j riêng đã được thay bằng bản gộp j+k. Trạng thái mới
và bằng chứng nằm trong [báo cáo Tăng rơi PvP](PVP_DROP_EVENTS.md). Nội dung
trạng thái phía trên là bản ghi lịch sử tại lúc phát hành mã j, chưa phải
xác nhận website đã chạy j.
