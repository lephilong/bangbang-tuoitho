# Sự kiện còn khóa: kết quả đối chiếu và dữ liệu còn thiếu

Bản cập nhật `bb-event-math-20261219f` bổ sung kiểm tra điều kiện và cách tra cứu
trong Trung tâm sự kiện. **Không có sự kiện khóa nào được mở chơi trong bản này.**
Danh mục hiện có 23 mục: 6 mục đã có chức năng và 17 mục chưa có đủ luật máy chủ.
Không được dùng trạng thái “đạt điều kiện” của client để tự mở phòng, thu tiền,
trừ vé hoặc phát thưởng.

## Thay đổi có thể kiểm tra trên web

- Bộ lọc Tất cả / Sự kiện có sẵn / Sự kiện chưa mở, số lượng 23 / 6 / 17.
- Luật & điều kiện hiển thị cấp nhân vật, trạng thái sảnh, lịch giờ Việt Nam và
  số tank vĩnh viễn đang sở hữu. Tank thuê và bản trùng không đủ điều kiện 5 tank.
- Điều kiện cập nhật khi thông tin tài khoản hoặc giờ máy chủ thay đổi; thiếu
  thông tin được ghi là chưa xác minh, không coi là đã đạt.
- Quỹ đầu tư hiển thị đúng 7 ngày: 20 + 6 × 10 = 80 Xu Khóa. Không dùng nhầm
  bảng quỹ trưởng thành 31 ngày.
- Điều kiện Quỹ đầu tư được sửa thành **cấp 16**, theo MathScript 93 MINLV,
  thay vì cấp 1 của dòng hoạt động chung. MAXLV=15 áp dụng cho quỹ trưởng
  thành khác; không dùng làm cấp tối đa của Quỹ đầu tư.
- Xác minh giá nguồn 100 cho Quỹ đầu tư và Mua chung; chưa gắn loại tiền khi
  chưa có bằng chứng. Mua chung có gói bảo đảm 3206016, tham chiếu bốn hộp
  3206019/3206020/3206021/3206022. Chưa suy ra tỷ lệ hoặc cách chọn hộp.
- Vòng quay riêng hiển thị 12 ô bằng trọng số nguyên trong nguồn, không quảng
  cáo tỷ lệ trúng khi chưa biết cách áp dụng điều kiện của ô hiếm.
- Escape đóng bảng chi tiết và trả focus về nút mở; cửa sổ hẹp vẫn cuộn được.

“Sự kiện có sẵn” chỉ là các chức năng đã có máy chủ hỗ trợ. Điều kiện cấp,
trạng thái và giờ mở thực tế vẫn được kiểm tra riêng. Ví dụ Xếp hạng có trong
nhóm này nhưng không thể vào ngoài 09:00–22:00.

## Nguồn và giới hạn bằng chứng

[Bản trích bảng nguồn](evidence/EVENTS_REMAINING_SOURCE.json) lưu 17 dòng hoạt động,
7 dòng quỹ, 12 dòng vòng quay, nhiệm vụ 27010 và vật phẩm vé 2600054. Chỉ có bảng
mẫu client; không có dữ liệu tài khoản. Hash đầu vào và các controller AS3 liên
quan được ghi cùng bản trích để có thể đối chiếu lại.

### Bổ sung bảng công thức bị bỏ sót

Lần rà trước tìm theo tên `Expression`, nhưng PreloadTempFromDat.as đăng ký
`MathScriptTemplate_table.xml` với `ExpressionData.parseData`. Database đang có
174 dòng MathScript. Việc thiếu Expression 93/501/502/503 trong báo cáo trước
là do phạm vi tìm kiếm chưa đầy đủ; các công thức này đã được tìm thấy.

[Trích công thức và gói quà](evidence/EVENT_MATH_SOURCE.json) giữ nguyên bốn
dòng 93/501/502/503 và năm ItemTemplate liên quan. Chạy
`python tools/build_event_constants.py --check` để đối chiếu file runtime với
bằng chứng. Bộ sinh chỉ chấp nhận phép gán hằng số nguyên; không chạy `eval`,
không tự đoán giá/cấp khi thiếu dòng hoặc trường.

Bộ dữ liệu đang có là snapshot mẫu của dự án đang sử dụng, có cả tên và ngày
đã được sửa cho bản offline. Nó **không chứng minh** cấu hình của máy chủ thương
mại Bang Bang hoặc máy chủ Netzone hiện tại. Mã client mô tả giao thức và cách
trình bày, không cung cấp toàn bộ cách tính thưởng của máy chủ.

## Danh sách đầy đủ 17 mục chưa mở

| ID hoạt động | Sự kiện | Đã tìm được | Còn thiếu để chơi và nhận thưởng đúng luật |
| --- | --- | --- | --- |
| 1 | Đấu đội | Lịch/cấp, ba dòng thưởng thêm DailyBattleSettle loại 4 | Đăng ký đội, xếp vòng, cách gắn thưởng với kết quả từng vòng |
| 2 | Siêu giải đấu | Lịch cuối tuần/cấp | Xếp cặp, thể thức thắng giải, thưởng từng hạng |
| 3, 5 | Giải đấu vui vẻ | RuleDescription 1, lịch/cấp, ba dòng thưởng thêm loại 0 | Điểm từng hành động, xác suất thẻ điểm, thưởng theo hạng và quyết toán trận |
| 4, 6, 7 | Tăng rơi PvP | Enum AT_PVP_MATCH_MULTI_DROP, danh sách map và tham số | Bảng rơi cơ sở, ý nghĩa và cách áp dụng tham số, quyết toán chống nhận trùng |
| 401, 402 | Hỏa lực | RuleDescription 2, cấp 8, 5 tank vĩnh viễn, đồng đội không trùng tank | Hệ số máu/tốc bắn/hồi chiêu/khống chế/hồi sinh và thưởng trận |
| 403, 404 | Bóng lửa | RuleDescription 5, cấp 8, Q/đạo cụ/dung nham, 8 tank theo tuần | Danh sách tank do máy chủ chọn, lực đẩy theo HP, bảng rơi, sát thương và thưởng |
| 351 | Lucky Roulette riêng | Quest 27010 → vé 2600054 → Roulette loại 14; 12 ô, tổng trọng số 10.000.000 | Hạn vé thay thế, điều kiện nGetUseCount=10 của ô 146, mua/đổi vé và bảng xếp hạng |
| 99007 | Người chơi quay lại | Stage loại 8, nhiệm vụ đăng nhập nhóm 70 và thắng nhóm 71 | Ngưỡng vắng mặt, các dòng Stage loại 8 và Quest nhóm 70/71 trong cấu hình phát thưởng |
| 99016 | Online cao điểm | Thông báo bắt đầu và từng đợt từ máy chủ | Chu kỳ szParam1, lịch và phần thưởng từng đợt |
| 99035 | Mua chung | RuleDescription 11; giới hạn mô tả 20 phần/ngày; MathScript 502 giá 100; 503 gói bảo đảm 3206016; 501 bốn hộp 3206019–3206022 | Loại tiền, tổng phần và limit từ szParam1/2, cách chọn hộp bảo đảm và người trúng |
| 99036 | Quỹ đầu tư | Fund loại 1, bảy ngày 20/10/10/10/10/10/10; MathScript 93 PRICE2=100/MINLV=16; FundUtil tính theo ngày lịch và cho xem quà ngày trước chưa nhận | Loại tiền, kỳ mở và trạng thái mua/nhận ngày do máy chủ xác nhận |
| 99042 | Thưởng giờ toàn máy chủ | NotifyGlobalTimeAwardInfo.m_awardTime | Giờ phát, điều kiện được nhận và bảng thưởng |

Các dòng có nhiều ID là nhiều phiên lịch của cùng loại hoạt động, tổng cộng
đúng 17 mục. Không dùng phần thưởng hiển thị trên nút/szDropItems làm định lượng
phần thưởng để cấp cho nhân vật.

### Mâu thuẫn vé vòng quay cần giữ rõ

Quest 27010 ghi đăng nhập hằng ngày, cấp 1–99, nhận 1 vé, kỳ
01/01/2025–31/12/2030. Nhưng ItemTemplate 2600054 vẫn ghi hạn 24/10/2016.
Không tự xóa hạn hoặc phát vé vô hạn để làm nhiệm vụ trông như đã hoạt động.
Ô thưởng 146 có `nGetUseCount=10`; chưa biết đó là điều kiện, hạn mức hay cơ chế
khác trên máy chủ, nên không chuẩn hóa trọng số thành xác suất thực tế.

## Xác minh bản cập nhật

- 13 ca kiểm tra hoạt động: phân nhóm 23/6/17, ranh giới giờ/cấp/ngày, tank trùng
  và tank thuê, trạng thái chưa đồng bộ, điều kiện đạt không mở sự kiện thiếu luật.
- 4 ca Python kiểm tra bộ sinh hằng số, từ chối công thức thực thi, dòng/trường
  thiếu hoặc trùng và gói quà không khớp tham chiếu.
- Toàn bộ bộ kiểm tra JavaScript thông thường: 262 ca đạt.
- Trình duyệt staging kiểm tra 7 bảng chi tiết, ba bộ lọc, giữ khóa nhận thưởng,
  Escape trả focus và cửa sổ 1280/390 px. Không có lỗi JavaScript.
- [Bằng chứng phát hành](evidence/EVENT_MATH_VALIDATION.json): cả bốn file
  công khai khớp SHA-256 của bản sửa, màn hình đăng nhập tải thành công.

Phần PvE tổ đội hai người đã phát hành trước đó giữ nguyên. Bản cập nhật này
chỉ thay client và tài liệu, không đổi database, phần thưởng, máy chủ trận hoặc
khởi động lại dịch vụ đang có người chơi.
