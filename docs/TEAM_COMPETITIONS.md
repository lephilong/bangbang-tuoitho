# Đấu đội, Siêu giải đấu và thưởng vật phẩm/EXP

Bản `bb-team-events-20261219l` gộp các bản j/k chưa được áp dụng trên website
với hai mục mới **Đấu đội (1)** và **Siêu giải đấu (2)**. Danh mục mã hiện tại:
**17 mục có handler thật, 6 mục chiến đấu vẫn khóa**. Trạng thái website được
xác nhận riêng, không suy ra từ việc đã đẩy GitHub.

## Đường vào và đội hình

Event → Đấu đội hoặc Siêu giải đấu → Đi đến. Mỗi người tự bấm Đăng ký vào đội
hình. Cần 5 nhân vật thật cùng một đội Guild; không tự đăng ký người khác hoặc
thay bằng bot. Đội trưởng/chủ/phó Guild bấm Chốt đội hình sau khi đủ người, tất
cả ở sảnh và đủ cấp 5. Mỗi ngày cần chốt lại. Đội trưởng có thể hủy đội hình
chưa khóa để đăng ký lại, kể cả khi có thành viên đã đổi đội/rời Guild.

Cỡ đội 5 người, yêu cầu hai Guild khác nhau, bản đồ Việt Dã (7), hai phe PK
và cách chốt đội là **cấu hình riêng**. Việc đăng ký cup không tự ghi tên hay
thay thứ hạng ở BXH Đấu đội. Không thu phí. Chỉ có phiên GATE đã xác thực mới
chiếm được vị trí; phòng đang khóa không cho thêm bot/đổi phe/mời người ngoài.

## Đấu đội

Giữ lịch nguồn **20:00–21:02 mỗi ngày, giờ Việt Nam**, cấp 5. Giờ 21:02 theo
nDuration=62, dù mô tả cũ ghi 21:00. ActivityTemplate nId=1 xác nhận được thách
đấu đội xếp trên trong phạm vi **10 hạng**: thắng đổi hạng, thua giữ nguyên.
Hòa giữ nguyên là luật riêng. Đăng ký lần đầu vào cuối BXH là luật riêng;
BXH hiện giữ qua tuần, không tự xóa hay reset hạng.

Sau khi hai đội chốt, đội ở dưới bấm Thách đấu. Đội trưởng đối thủ bấm Chấp
nhận trong 60 giây. Hai đội hình khóa khi có lời mời đang chờ. Khi được chấp
nhận, máy chủ tạo đúng 10 vị trí người thật, tự vào chọn tank và dùng luồng
trận 5v5 hiện có. Lời mời hết hạn, từ chối, đổi đội hoặc hủy chọn xe không phát
quà và không tạo người thắng. Giới hạn 60 giây xác nhận, 15 phút bắt đầu trận
và tối thiểu 60 giây chiến đấu để xét kết quả/quà là **cấu hình riêng**.

Trận đã được xác nhận trong giờ có thể hoàn tất sau giờ đóng. Cả 10 nhân vật
phải đã vào trận. Kết quả lấy từ arena máy chủ, không nhận điểm/người thắng từ
HTTP. Thành viên bỏ cuộc không có suất quà cá nhân. Trận hủy hoặc dưới điều
kiện tối thiểu không đổi hạng. Đóng kết quả về sảnh; không dùng nút rematch để
biến phòng khóa thành phòng tự do.

## Thưởng ngày Đấu đội và EXP qua Hòm thư

DailyBattleSettleTemplate loại 4 có ba dòng, giữ nguyên Bạc và EXP:

| Trận đủ điều kiện trong ngày | Bạc nguồn | EXP nguồn | Vật liệu cố định thử nghiệm |
| --- | --- | --- | --- |
| 1 | 1.000 | 308 | 20 Topaz + 20 Mảnh Sắt |
| 2 | 900 | 270 | 15 Topaz + 15 Mảnh Sắt |
| 3 | 800 | 231 | 10 Topaz + 10 Mảnh Sắt |

Lượng vật liệu lấy từ phần xem trước szShowItems, **không phải bảng rơi
FirstDrop đã khôi phục**. Snapshot không có bảng FirstDrop tương ứng nên dùng
lượng này làm quà cố định riêng. Ngày tính theo lúc máy chủ quyết toán (VN).
Cách xét thời lượng và chuyển thưởng/EXP sang Hòm thư là luật riêng.

Mỗi nhân vật nhận đủ tiền, vật liệu và EXP trong cùng giao dịch nhận thư.
EXP có hiển thị trong Hòm thư; dùng CHAR_BASIC native để đồng bộ thanh EXP/
cấp sau nhận. Lỗi túi/ví/giới hạn EXP/đóng gói packet rollback toàn bộ. Gửi lại
cùng yêu cầu hoặc nhận lại thư đã nhận không cộng thêm EXP/vật phẩm.

## BXH tuần Đấu đội

LeagueRewardView.createClanRewardData tham chiếu 2007101–2007110; ItemTemplate
mô tả đây là quà hạng tuần 1–10. Đã tìm đủ **40 dòng ItemPresent**, đều ràng
buộc, không thời hạn; giữ nguyên loại tiền, vật phẩm và số lượng từng gói.
Ví dụ hạng 1: 200 Xu Khóa + 250 Mảnh Sắt + 200 Ruby + 100 Huân chương danh dự đội.
[Toàn bộ gói và bằng chứng nguồn](evidence/TEAM_COMPETITIONS_SOURCE.json).

Chốt Thứ Hai 00:00 VN là lịch riêng. Chỉ xét đội thuộc top 10 thực tế và có ít
nhất một trận đủ điều kiện trong tuần; không nâng đội hạng 2 thành hạng 1 chỉ
vì đội hạng 1 không thi đấu. Mỗi người trong đội hình cuối cùng đã thi đấu tuần
đó nhận một gói, trừ người bỏ cuộc lượt đó. Điều kiện tối thiểu và cách chọn
người nhận là luật riêng vì snapshot không có mã quyết toán máy chủ.

Luật quà của tuần lưu cố định từ trận đầu; quà tuần chốt một lần. Hòm thư đầy
vẫn giữ nguyên gói để gửi lại. Huân chương là vật liệu trong túi, **không tự
cộng điểm hay quỹ Guild**; không bổ sung cửa hàng đổi huân chương mới ở bản này.

## Siêu giải đấu thử nghiệm

Giữ lịch nguồn **Thứ Bảy/Chủ Nhật 19:00–20:00 VN**, cấp 5. LeagueRuleView và
LeagueRoundRuleWindow đọc ruleDec/leagueRule do máy chủ gửi; LeagueRewardView
đọc arrPrize cho giải đấu. Không lấy gói BXH tuần Đấu đội gán làm giải cup.

Toàn bộ thể thức dưới là **cấu hình riêng**:

- Một giải/ngày, nhận bốn đội đã chốt từ bốn Guild khác nhau. Khi đủ bốn đội
  ở sảnh, khóa nhánh. Seed ưu tiên BXH Đấu đội, đội chưa có hạng theo ID đội.
- Hai bán kết **1–4, 2–3**, rồi chung kết giữa hai đội thắng. Hai đội thua bán
  kết đồng hạng 3, không có trận tranh hạng 3. Các đội thắng đóng kết quả/về
  sảnh để vào chung kết tự động. Nhánh mở đúng giờ được hoàn tất sau 20:00.
- Hòa trên tổng kết trận thì nhánh giải ưu tiên seed cao hơn; đây là xử lý
  nhánh, không ghi đè màn hình hòa của trận PK.
- Quà mỗi thành viên đủ điều kiện: hạng 1 **200**, hạng 2 **100**, hạng 3
  **50 Phiếu skin Tank**. Không thưởng ngày loại 4 cho các lượt cup.
- Nếu chọn xe/trận bị hủy hoặc không đạt điều kiện, hủy giải đó; không tự chọn
  người thắng/phát quà cup. Các trận khác đã bắt đầu có thể chơi hết. Chưa có
  vé vớt, đấu lại hoặc bồi hoàn phí vì bản này không thu phí.
- Khởi động lại dịch vụ hủy nhánh/lời mời chưa hoàn tất. BXH đã chốt, kết quả
  đã xong và các thư chờ không bị reset. Chưa phục hồi giải đang chơi qua restart.

## Kiểm tra và phạm vi còn thiếu

200 ca Python (1 bỏ qua do thiếu fixture native local), 268 ca JavaScript.
Bản sao database riêng tạo 20 nhân vật QA, chạy bốn BattleArena 5v5: thách đấu,
hai bán kết, chung kết; dùng đồng hồ/điểm arena điều khiển trên bản sao để
kiểm tra quyết toán. Đã đổi hạng, gửi đúng 20 quà cup, nhận EXP và gói tuần gốc,
kiểm tra gửi lại không nhận thêm. Không sửa database người chơi hoặc giả kết
quả từ API công khai.

Trình duyệt staging kiểm tra đăng ký thật, retry, hủy đội hình, khóa chốt khi
chưa đủ người, luật riêng, quà cup, cửa sổ hẹp và quyền đăng nhập. Kiểm tra
nhận thư EXP trên trình duyệt dùng thư QA tạo riêng ở staging; nguồn tạo quà
qua trận đã được kiểm tra riêng với arena thật trên bản sao dữ liệu.

Sáu mục còn khóa: Giải đấu vui vẻ (3,5), Hỏa lực (401,402), Bóng lửa (403,404).
Chưa có đủ luật tính điểm/thẻ rơi, hệ số chiến đấu hoặc luật đẩy/đạo cụ để xác
minh và đưa vào các engine hiện có. Bản này không coi chúng là đã chơi được.
[Chi tiết kiểm tra/phát hành](evidence/TEAM_COMPETITIONS_VALIDATION.json).

## Trạng thái phát hành tại lần ghi báo cáo

Runtime `54c4a56` đã được đẩy cả master và codex/lobby-hud-reference. Website
vẫn giữ baseline i trong lần kiểm tra, còn hai kết nối native. Hàng chờ k đã
được thay bằng bản gộp j+k+l; không khởi động lại máy chủ đang có kết nối.

Đã xác nhận tiến trình phát hành trên máy chủ và tiến trình kiểm tra trình
duyệt headless riêng đang chạy. Máy chủ cần ba lần không kết nối, cách nhau
15 giây, trước khi kiểm tra hash live/staging, sao lưu mã/database và cập nhật.
Có kiểm tra health/hash origin, khôi phục mã nếu triển khai lỗi. Hàng chờ hết
hạn sau 24 giờ nếu không có khoảng rảnh; thay đổi mã live/staging sẽ làm dừng
hàng chờ để tránh ghi đè bản khác. Sau cập nhật, kiểm tra trình duyệt sẽ đối
chiếu build, đăng nhập và hash chín tệp với commit runtime.

Chưa đánh dấu website đã lên bản l hoặc đã qua kiểm tra công khai trong bản
ghi này. Trạng thái staging và phát hành được tách riêng trong bằng chứng.
