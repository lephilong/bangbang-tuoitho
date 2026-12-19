# Ba phiên Tăng rơi PvP và các luật thi đấu còn thiếu

Bản `bb-pvp-drops-20261219k` gộp toàn bộ chức năng j chưa phát hành với ba mục
Tăng rơi PvP (4, 6, 7). Danh mục có **15 mục có chức năng, 8 mục còn khóa**.
Bản website phải được xác nhận riêng theo build thực tế; mã đã lên GitHub
không có nghĩa máy chủ đang chạy bản đó.

## Nguồn đã đối chiếu

CharTool xử lý AT_PVP_MATCH_MULTI_DROP bằng cách vào ROOM_PVP và gọi
requestStarMatch. Vì vậy ba mục này áp dụng trên **ghép ngẫu nhiên PvP thường**,
không cần dựng một luật chiến đấu mới. ActivityTemplate xác nhận:

| ID | Giờ Việt Nam mỗi ngày |
| --- | --- |
| 4 | 10:00–11:00 |
| 6 | 15:00–16:00 |
| 7 | 21:00–22:00 |

Yêu cầu cấp 1. Giữ tập bản đồ trong szParam1, lấy giao với các bản đồ PK đang
hỗ trợ: 1, 4, 17, 18, 19, 20, 21. Khi ghép trong khung giờ, chọn đều trong
nhóm này; chọn đều là cấu hình riêng. Chưa giải nghĩa số sau dấu hai chấm;
không lấy các số 50/80/100... làm xác suất rơi.

Snapshot không có FirstDropTemplate, không có MapDrop cho bảy map PK và
nNormalDropId của chúng trống. Mô tả sự kiện nói tăng gấp đôi vật liệu nhưng
không cung cấp bảng rơi cơ sở. [Bằng chứng nguồn](evidence/PVP_DROP_SOURCE.json)
ghi hash đầu vào, ba dòng hoạt động và các trường thiếu.

## Luật thử nghiệm riêng được công bố trên giao diện

- Gói cơ sở **20 Topaz + 20 Mảnh Sắt**, tăng gấp đôi thành **40 + 40** mỗi trận.
  Đây là quà cố định của bản thử nghiệm, chưa phải bảng rơi ngẫu nhiên gốc.
- Tối đa **3 trận đủ điều kiện/ngày**, tính chung ba phiên. Không thu phí.
- Chỉ trận ghép ngẫu nhiên thực sự qua bộ ghép đội, có nhân vật thật ở cả hai
  phe khi bắt đầu, đã vào trận, hoàn tất và không bỏ cuộc. Rank, phòng tự tạo,
  luyện bot, Guild và PvE không nhận gói này.
- Tối thiểu **60 giây thời lượng trận do máy chủ quyết toán**. Không nhận
  thời gian, điểm, người thắng hay lượng thưởng từ HTTP/client.
- Khóa phiên sự kiện, người chơi, điều kiện cấp và toàn bộ quà theo lúc bắt đầu
  chiến đấu. Ngày quota theo ngày bắt đầu (VN). Trận bắt đầu đúng giờ vẫn được
  xét nếu kết thúc sau giờ đóng hoặc sau nửa đêm; thời gian chờ/chọn xe không
  tính là thời lượng trận.
- Quà gửi Hòm thư sau khi quyết toán. Hòm thư đầy giữ nguyên quà và thử gửi
  lại. Lỗi lưu trận rollback cả quyền nhận quà; tải lại/quyết toán lại không
  phát thêm. Điểm rank không thay đổi vì đây là PvP thường.

Vào **Event → Tăng rơi PvP → Đi đến → Tạo đội ghép ngẫu nhiên** trong giờ mở.
Mời bạn nếu muốn, chờ thành viên sẵn sàng rồi bấm Vào game để ghép đối thủ cùng
số người. Cần có đội người thật đối thủ. Có thể xem luật/lịch/quà ngoài giờ,
nhưng nút tạo đội từ bảng sự kiện bị khóa khi đóng giờ hoặc hết quota ngày.
Tham gia ghép thường từ đường khác vẫn được xét nếu đủ đúng các điều kiện này.
Xem lịch sử quà trong bảng sự kiện hoặc nhận thư ở sảnh.

## Tám mục còn khóa sau lần rà này

| Mục | Đã xác minh thêm / phần còn thiếu |
| --- | --- |
| Đấu đội (1) | ActivityTemplate nói thách đấu đội xếp trên trong phạm vi 10 hạng; thắng đổi hạng, thua giữ nguyên. Đã sửa hướng dẫn cũ vốn nói thiếu thể thức xếp vòng. Còn thiếu đăng ký/lưu BXH đội và quyết toán thưởng. TeamTemplate hiện có là bảng cấp, phí duy trì, vinh dự Guild; không phải bảng BXH thi đấu. |
| Siêu giải đấu (2) | Có lịch cuối tuần, cấp 5 và tham số 3 chưa đủ nghĩa. Chưa có thể thức xếp cặp, vòng thắng và quà từng hạng. |
| Giải đấu vui vẻ (3,5) | Có bản đồ 80/81, thẻ điểm, hạ người xếp trên và ba mức thưởng ngày. Chưa có cách tính điểm hành động, rơi thẻ và quà thứ hạng để quyết toán đúng. |
| Hỏa lực (401,402) | Có lịch/cấp/5 tank và yêu cầu đồng đội khác tank. Chưa có hệ số HP, bắn, cooldown, khống chế, hồi sinh và thưởng. Các dòng BattleExp có mode 1/2 không chứng minh là hệ số Hỏa lực. |
| Bóng lửa (403,404) | Có lịch, danh sách trọng số loại tank, tank theo tuần, Q đẩy theo máu và dung nham. Chưa có danh sách chọn thực tế từ máy chủ, hệ số đẩy/sát thương, luật đạo cụ và thưởng. |

Không ghi nhận tám mục này là chơi được hoặc phục hồi đúng Netzone.

## Kiểm tra

Bộ Python có 188 ca (1 bỏ qua do thiếu native fixture local); JavaScript 266 ca
đạt. Tám nhóm mới kiểm tra lịch, bản đồ, điều kiện, quota đồng thời, snapshot,
rollback, gửi/nhận thư thật và chống giả tiến độ từ client.

Trên bản sao database riêng đã dựng **BattleArena thật với hai nhân vật**,
khóa luật ở 10:59, kết thúc ở 11:00:01, quyết toán hai lần, lưu đúng hai dòng
quà/hai lịch sử và nhận đủ 40 + 40 ở mỗi nhân vật. Không sửa database người chơi.

Trình duyệt staging kiểm tra bộ lọc 15/8, mô tả Đấu đội mới, quy tắc và trạng
thái đóng giờ, cửa sổ 1280/390 px và callback tạo đội ngẫu nhiên thật. Chỉ ở
bước kiểm tra callback, cờ active trong phản hồi UI được giả lập vì chạy ngoài
giờ; đồng hồ/quà máy chủ không đổi. Kiểm thử trận/thưởng dùng bản sao dữ liệu
nói trên, không tuyên bố đã đánh trận qua trình duyệt trong giờ production.

[Chi tiết kết quả kiểm tra và trạng thái phát hành](evidence/PVP_DROP_VALIDATION.json).

## Trạng thái phát hành tại lần ghi báo cáo

Runtime `cbcec05` đã lên cả master và codex/lobby-hud-reference. Lần kiểm tra
công khai thấy website vẫn là bản i; bản j riêng chưa được áp dụng vì còn hai
kết nối. Đã thay hàng chờ j bằng bản gộp j+k, giữ nguyên máy chủ đang chạy.

Tiến trình trên máy chủ đã xác nhận đang chờ: cần ba lần không kết nối cách
nhau 15 giây; trước khi cập nhật kiểm tra hash live/staging, sao lưu mã/database,
khởi động lại và kiểm tra health/hash origin. Nếu lỗi triển khai thì khôi phục
mã cũ. Hàng chờ dừng sau 24 giờ nếu không có khoảng rảnh. Nếu live hoặc staging
đã thay đổi so với bản được ghim thì dừng để tránh ghi đè bản khác.

Một tiến trình kiểm tra trình duyệt headless riêng đã xác nhận đang chạy,
chờ triển khai xong mới kiểm tra màn hình đăng nhập và hash năm file công khai
so với commit runtime. Chưa ghi nhận deployment/public verification thành công
trong báo cáo này. Không dùng lỗi 403 từ urllib trên máy chủ làm kết luận rằng
người chơi không vào được web: kiểm tra trình duyệt công khai đã trả HTTP 200.

Bổ sung bản l: hàng chờ k được thay bằng bản gộp j+k+l. Xem [trạng thái thi đấu
đội](TEAM_COMPETITIONS.md) và thời điểm kiểm tra đi kèm; phần trên là lịch sử.
