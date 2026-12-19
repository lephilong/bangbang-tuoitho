Bản m: [Hỏa lực và rà sáu phiên còn lại](FIREPOWER_EVENTS.md) — 19/23 có handler, 4 phiên còn khóa.

# Sự kiện còn khóa: kết quả đối chiếu và dữ liệu còn thiếu

Bản `bb-source-events-20261219h` mở **Vòng quay may mắn riêng và Mua chung
chơi thật**; xem [luật nguồn, cấu hình riêng và hướng dẫn](SOURCE_ROULETTE_CLOUD.md).
Bản mới `bb-source-extras-20261219i` có **thưởng BXH ngày, Vé Siêu Quay và
Quả cầu thần bí dùng được**; [hướng dẫn và giới hạn nguồn](ROULETTE_RANK_AND_TOOLS.md).
Quỹ đầu tư đã mở trước đó: [hướng dẫn](FINANCE_FUND.md).
Bản `bb-vip-welfare-20261219j` thêm vòng VIP, BXH tổng kỳ và ba mục quà bằng
cấu hình riêng: [luật và giới hạn](VIP_AND_WELFARE.md).
Bản `bb-pvp-drops-20261219k` gộp j và bổ sung ba phiên Tăng rơi PvP thật bằng
gói vật liệu riêng: [luật, kiểm tra và tám mục còn thiếu](PVP_DROP_EVENTS.md).
Bản `bb-team-events-20261219l` thêm Đấu đội và cup bốn đội: [luật nguồn và
cấu hình riêng](TEAM_COMPETITIONS.md).
Danh mục mã hiện có 23 mục: 17 mục có chức năng và 6 mục thi đấu còn khóa.
Không được dùng trạng thái “đạt điều kiện” của client để tự mở phòng, thu tiền,
trừ vé hoặc phát thưởng.

## Thay đổi có thể kiểm tra trên web

- Bộ lọc Tất cả / Sự kiện có sẵn / Sự kiện chưa mở, số lượng 23 / 17 / 6.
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
- Vòng quay riêng đã nhận vé/quay/mở trứng thật. Tỷ lệ hiển thị theo luật kỳ thử
  nghiệm, công bố rõ cách áp dụng trường ô hiếm chưa xác minh từ máy chủ gốc.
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

## Danh sách 6 mục ở thời điểm bản l (lịch sử)

| ID hoạt động | Sự kiện | Đã tìm được | Còn thiếu để chơi và nhận thưởng đúng luật |
| --- | --- | --- | --- |
| 3, 5 | Giải đấu vui vẻ | RuleDescription 1, lịch/cấp, ba dòng thưởng thêm loại 0 | Điểm từng hành động, xác suất thẻ điểm, thưởng theo hạng và quyết toán trận |
| 401, 402 | Hỏa lực | RuleDescription 2, cấp 8, 5 tank vĩnh viễn, đồng đội không trùng tank | Hệ số máu/tốc bắn/hồi chiêu/khống chế/hồi sinh và thưởng trận |
| 403, 404 | Bóng lửa | RuleDescription 5, cấp 8, Q/đạo cụ/dung nham, 8 tank theo tuần | Danh sách tank do máy chủ chọn, lực đẩy theo HP, bảng rơi, sát thương và thưởng |

Các dòng có nhiều ID là nhiều phiên lịch của cùng loại hoạt động, tổng cộng
đúng 6 mục. Không dùng phần thưởng hiển thị trên nút/szDropItems làm định lượng
phần thưởng để cấp cho nhân vật.

### Mâu thuẫn vé vòng quay cần giữ rõ

Quest 27010 ghi đăng nhập hằng ngày, cấp 1–99, nhận 1 vé, kỳ
01/01/2025–31/12/2030. Nhưng ItemTemplate 2600054 vẫn ghi hạn 24/10/2016.
Không tự xóa hạn hoặc phát vé vô hạn để làm nhiệm vụ trông như đã hoạt động.
Ô thưởng 146 có `nGetUseCount=10`; chưa biết đó là điều kiện, hạn mức hay cơ chế
khác trên máy chủ, nên không chuẩn hóa trọng số thành xác suất thực tế.

## Xác minh lịch sử trước bản k

- 13 ca kiểm tra hoạt động: phân nhóm 23/9/14, ranh giới giờ/cấp/ngày, tank trùng
  và tank thuê, trạng thái chưa đồng bộ, điều kiện đạt không mở sự kiện thiếu luật.
- 4 ca Python kiểm tra bộ sinh hằng số, từ chối công thức thực thi, dòng/trường
  thiếu hoặc trùng và gói quà không khớp tham chiếu.
- Bộ kiểm tra tại lần rà cũ: JavaScript 264 ca đạt. Python: 164 ca, 1 bỏ qua,
  không thất bại. Chi tiết sự kiện mới trong hướng dẫn liên kết ở đầu báo cáo.
- Trình duyệt staging kiểm tra 7 bảng chi tiết, ba bộ lọc, giữ khóa nhận thưởng,
  Escape trả focus và cửa sổ 1280/390 px. Không có lỗi JavaScript.
- [Bằng chứng phát hành](evidence/EVENT_MATH_VALIDATION.json): cả bốn file
  công khai khớp SHA-256 của bản sửa, màn hình đăng nhập tải thành công.

Phần PvE tổ đội hai người đã phát hành trước đó giữ nguyên. Bản g bổ sung hai
bảng riêng để lưu mua quỹ và ngày đã nhận, không chuyển đổi hay xóa dữ liệu cũ.
Bản h bổ sung các bảng vé, lượt quay, đợt và suất Mua chung riêng; xem hướng dẫn
đầu báo cáo. Cần khởi động lại dịch vụ khi không còn người chơi để nạp API mới.
Kết quả kiểm tra bản f được giữ trong liên kết bằng chứng lịch sử ở trên;
kết quả chơi thật của bản g/h có trong hướng dẫn từng sự kiện và bằng chứng
phát hành tương ứng.

Ba mục quà 99007/99016/99042 trước đây khóa do thiếu bảng máy chủ đã mở
bằng luật riêng công bố trong bản j. Không có thêm bằng chứng rằng các lịch,
ngưỡng và lượng quà riêng đó là cấu hình Netzone.

Báo cáo bản j là lịch sử khi còn 11 mục khóa. Ba phiên 4/6/7 đã có luật
quà riêng trong bản k; tám mục còn lại được liệt kê đầy đủ ở trên.

Bản k: Python 188 ca (1 bỏ qua), JavaScript 266 ca đạt; kiểm tra trận và thư
thưởng thật trên bản sao dữ liệu, UI 15/8 trên staging. Trạng thái website
được ghi riêng trong [báo cáo phát hành](PVP_DROP_EVENTS.md).

Bản l phục hồi đủ mười gói tuần Đấu đội từ source; Bạc/EXP ngày giữ trường
nguồn, vật liệu xem trước được dùng làm quà cố định riêng. Hai handler 1/2 đã
có trận và thưởng thật; sáu mục còn lại vẫn khóa. Trạng thái website ghi riêng
trong [báo cáo thi đấu đội](TEAM_COMPETITIONS.md).

Bản m đã mở 401/402 Hỏa lực với hệ số lấy từ buff/Effect nguồn và luật quà riêng.
Bốn phiên 3/5/403/404 còn khóa; có thêm bằng chứng về Bóng lửa, nhưng chưa có
map 80/81/130 chạy trong runtime (đã tìm lại file 80/81), arena FFA và các chuỗi hiệu ứng/đạo cụ cần thiết.
Xem hướng dẫn bản m ở đầu tài liệu để biết trạng thái hiện tại và giới hạn kiểm tra.
