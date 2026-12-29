# Kế hoạch hoàn thiện Bang Bang theo Bang Bang Dark — M870

Ngày bắt đầu: 28/12/2026. Bản nền: `68e7695` / `bb-wheel-m869-20261228`.

## Điều phối

Codex phụ trách nghiệm thu, tích hợp, kiểm tra chung, GitHub và website. Ba phiên
Claude Code chạy trên ba Git worktree riêng. Model cấu hình: `GLM-5.4`, dự phòng
`Qwen4-35B-A3B`. Worker gửi commit cùng bằng chứng và kết quả kiểm tra cho leader;
worker không tự triển khai hoặc thay đổi dữ liệu tài khoản trên website.

| Agent | Nhánh | Phạm vi chính | Giao diện sở hữu |
|---|---|---|---|
| A — Combat | `team/m870-combat` | PvP, phòng, PvE tổ đội, xếp hạng, quyết toán | Phòng PvE/PvP và bảng rank trong module riêng |
| B — Guild/VIP | `team/m870-social` | Guild, quyền thành viên, đội, VIP và quyền lợi | Module Guild, VIP trong `m832_meta.js` |
| C — Shop/Events/UI | `team/m870-experience` | Mua/đổi/nhận quà, sự kiện và bố cục | Shop, vòng quay, sự kiện, CSS chung |

Leader sở hữu `index.html`, `m8_ui.js`, phiên bản cache, worklog và manifest phát
hành. Mọi yêu cầu sửa file chung phải được ghi lại để leader tích hợp.

## Thứ tự ưu tiên

1. **P0 — Chơi và nhận thưởng đúng:** tái hiện lỗi tạo/vào phòng, sẵn sàng, tải
   trận, kết thúc, mất kết nối; kiểm tra dữ liệu của từng nhân vật và thao tác gửi lại.
2. **P0 — Kinh tế và quyền thao tác:** mua hàng, đổi quà, nhận VIP, quyền Guild;
   ví, kho và biên nhận phải nhất quán, mỗi thao tác nhận thưởng chỉ có hiệu lực một lần.
3. **P1 — Giao diện theo ảnh gốc:** sửa nút không bấm được, chồng chữ, thiếu icon,
   khung bị cắt, trạng thái đang tải/lỗi/trống. Đối chiếu 1280×800, 1024×768 và 800×600.
4. **P1 — Luồng nhiều người:** nghiệm thu hai phiên độc lập cho PvE tổ đội và Guild;
   kiểm tra PvP 5v5, chủ phòng rời, hủy ghép, người tải muộn và kết quả từng người.
5. **P2 — Độ đầy đủ sự kiện:** lập bảng tất cả đường vào sự kiện, điều kiện tham
   gia, phí, lịch, nhiệm vụ và thưởng; phân biệt sự kiện chơi được, lỗi và thiếu bằng chứng.
6. **P2 — Hiệu ứng và hiệu năng:** rà tank/skin, timeline, mask/filter và animation
   ngoài sảnh/kho/trận; đo thời gian tải, khung hình và RTT trước/sau thay đổi.

Mỗi đợt worker ưu tiên một hoặc hai lỗi có tác động cao và kiểm chứng được. Các
hạng mục tiếp theo được giao sau khi leader đánh giá bằng chứng của đợt trước.

## Tiêu chí nghiệm thu

- Có bước tái hiện hoặc phép thử thể hiện đúng lỗi đã gặp.
- Bản sửa tác động đúng đường đi thực của người chơi; kiểm tra lại sau tải lại
  trang, mở lại panel hoặc gửi lại yêu cầu khi có liên quan.
- Luật được gắn nguồn: **đã xác minh**, **cấu hình riêng**, hoặc **chưa xác minh**.
- Bản sửa giao diện có ảnh hoặc phép đo bố cục, thao tác nút và kích thước cửa sổ.
- Bản sửa nghiệp vụ có phép thử phù hợp cho quyền, giới hạn, trạng thái hoặc thưởng.
- Leader đọc diff, chạy các kiểm tra liên quan và kiểm tra tích hợp trước khi phát hành.
- Sau phát hành xác nhận build và hash file thực nhận trên domain; thay đổi máy chủ
  tuân thủ điều kiện không ngắt trận đang chơi.

Đóng 13 mục trong `BBDARK_PANEL_SPEC.md` chỉ phản ánh tài liệu đã đối chiếu; trạng
thái hoàn thành toàn bộ game cần bằng chứng nghiệm thu các luồng phía trên.

## Bằng chứng tham khảo và giới hạn hiện có

Ảnh/dump Bang Bang Dark: `90_lobby` đến `102_bag`, cùng các đợt chụp trước. Các
module gốc, catalog và asset đang có là nguồn kiểm tra bổ sung. Chỉ sử dụng nội dung
đã truy cập được; không suy ra mã máy chủ của bản tham khảo từ giao diện.

Các mục vẫn cần bằng chứng: xác suất từng ô vòng quay; trứng Minion/Optimus Prime;
số trang đổi quà; ý nghĩa 1266, phần thưởng mốc và chín ô Lửa Trại; hai nhãn PvE;
overlay Huấn luyện. Hiện vòng quay dùng xác suất bằng nhau và một số chi tiết Lửa
Trại dùng cấu hình riêng. Không coi các giá trị này là luật gốc đã xác minh.

Map130 và AI Santa không chặn tiến độ PvP, PvE, Guild, cửa hàng hoặc sự kiện khác.

## Trạng thái ban đầu

Ba worker A/B/C đã được khởi chạy bằng Claude Code CLI trên worktree riêng, có log,
checkpoint và báo cáo riêng. Bảng này chưa xác nhận sửa xong hạng mục nào của M870;
kết quả được ghi vào worklog sau khi leader nghiệm thu.

Kiểm tra bản nền do leader chạy lại: Python 227 kiểm tra, bỏ qua 1; JavaScript
307 kiểm tra đạt. Khi GLM trả 529 quá tải, hai phiên Combat và Guild/VIP được tiếp
tục bằng Qwen4 dự phòng; phiên Shop/Events/UI tiếp tục dùng GLM.


## Kết quả đợt đầu đã nghiệm thu

Ba worker đã chạy và được leader review; chi tiết tại
[BB_DARK_PARITY_M870_RESULTS.md](BB_DARK_PARITY_M870_RESULTS.md).
Đã phát hành bb-dark-team-m870-20261228: menu Tiện ích vòng quay gọn trong khung,
CSS runtime được tạo lại và kiểm tra tính nhất quán, giữ các bản vá M856.
Python 239 (bỏ qua 1), JavaScript 312 và browser ba kích thước đạt.

Backlog tiếp theo:
- A: PvP/ranked và PvE tổ đội hai client, trận kết thúc và tải lại; bổ sung bằng
  chứng cho các đường hiện mới đọc code hoặc dùng arena fixture.
- B: dùng thẻ VIP tới trạng thái/header/tải lại và UI Guild; tách rõ VIP native/
  phúc lợi đến khi có bằng chứng về hợp đồng dữ liệu.
- C: đối chiếu Shop và Nhiệm vụ ba kích thước; loading/error, xác nhận/hủy và
  cập nhật kho/ví bằng QA riêng.

Các mục này chưa được đánh dấu xong. Đợt mới tạo nhánh từ master hiện tại; giữ
worktree M870 để tra cứu, không sửa lại nhánh cũ đã được tích hợp.


## M871 đã nghiệm thu — ưu tiên UI gốc Dark

Yêu cầu mới thay hướng tự chỉnh UI: docs/DARK_UI_SOURCE_POLICY.md. Kết quả tại
[BB_DARK_PARITY_M871_RESULTS.md](BB_DARK_PARITY_M871_RESULTS.md).
Web/GitHub đã có M871a, Shop GoodsFrame gốc + sửa cache ảnh và HTTP error cache.
Python248(skip1), JS331; public browser ba kích thước, Tank/Skin/gift đã kiểm tra.

Ưu tiên tiếp: ItemBuyAskFrame native với bridge preview/apply an toàn; các nhánh
Shop còn lại; SummerRankFrame/row renderers và ClanRankListFrame theo bản đồ
DARK_UI_COMPONENT_MAP_M871.md; thay Tiện ích M870 bằng đường thao tác gốc.
Không tạo UI thay thế hoặc luật thưởng/xác suất khi thiếu nguồn. Source glyph,
ảnh, màu, font, tọa độ phải có provenance và kiểm tra browser thật.
