# M878 — cây Bạn bè và phần đầu FriendsFrame theo source Dark

Build đã triển khai `bb-dark-friends-m878-20261230`, nền live/Git M877 `fdd5ecd`.
Runtime chốt tại `fc264e3`.

## Giao diện và hành vi đã ghép

Đối chiếu lớp FriendsFrame đang được dùng trong client Dark đã lưu,
SHA-256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`,
class bắt đầu tại ký tự đã decode1232635 / byte1232695. Stylesheet nguồn có SHA
`aa6ea5c91c2fe6df00c8c4da718328599b444e14a3ae096c0b11a99912140abd`.

- Khôi phục viewport `.dark-friend-tree` bên trong `treeRelation`, ba nhóm theo
  thứ tự Sư Đồ, Bạn bè, Sổ đen. Mỗi nhóm mở/đóng độc lập; mặc định mở Bạn bè.
- Dùng nguyên kiểu chữ, màu, chiều cao34px, tam giác vàng và glyph người xanh
  bằng CSS có trong source. Bỏ nền gradient, bộ đếm/chevron chữ của cây cũ.
- Lọc tên theo source, mở nhóm có kết quả khi đổi từ khóa, reset scroll khi đổi
  tìm kiếm và giữ scroll/nhóm khi dữ liệu được làm mới.
- Gắn thanh cuộn gốc tại x244/y1, cao316: nút mũi tên, track wheel34px, cuộn
  viewport tự nhiên của browser, kéo thumb theo tỉ lệ stage. Cập nhật thumb sau
  dựng lại danh sách; hủy listener/observer khi đóng.
- Tên nhân vật trở về nhãn gốc x175/y80/rộng120, không nối thêm `LV` vào tên.
  Khôi phục huy hiệu cấp tại x103/y80, scale0,5 và ảnh đại diện64×64 tại30/55.
- Hiệu ứng cấp dùng lại đúng strip gốc M875,14frame/24fps; cập nhật khi tên,
  avatar hoặc cấp đổi. Dùng lifecycle quản lý WAAPI để pause/resume theo giảm
  chuyển động, hủy hiệu ứng cũ khi đổi cấp/đóng; không thêm player Flash.
- Hàng được chọn giữ trạng thái qua refresh; đóng hộp thao tác trả focus về
  hàng, giữ vị trí danh sách. Không sửa quyền hoặc logic quan hệ.

Xem [map source/UI](DARK_FRIENDS_TREE_M878.md) và
[bốn ảnh thanh cuộn gốc](M878_FRIENDS_SCROLLBAR_SOURCE.md). Cả bốn ảnh đã có
trong M84/M85; GET qua domain dự án trả200 và khớp SHA. Không phải năm ảnh đang
thiếu, không tạo hoặc thay bằng hình khác.

## Dò năm tài nguyên còn thiếu

Mở rộng ngoài bốn thư viện M877 đã rà: kiểm tra16.935 PNG hợp lệ trong các
thư viện/cache còn lại và nguồn tham khảo đã lưu. Với200 tệp cache dạng khác,
chỉ đọc8byte đầu; không tệp nào có chữ ký PNG nên không đọc payload. Thử đọc
danh mục bốn ZIP/7z; một ZIP không đọc được central directory nên không xác
minh được nội dung. Không có entry đúng tên để trích riêng. Không đọc âm thanh,
giải mã bảo vệ, thử mật khẩu hoặc tải bundle tổng.

Vẫn chưa có bytes đúng hash cho Trăng Sáng2900009, Bài Ca Noel2900012,
Chúc Mừng Năm Mới2900013, SVIP6 lớn và PNG strip Kim Cương Dark. FileList và
hash nhận diện vẫn đã rõ; M876 tiếp tục dùng timeline Flash Kim Cương gốc cho
hàng đang chọn, không coi đó là PNG Dark được khôi phục. Phạm vi cụ thể ở
[báo cáo dò ảnh](M878_ADDITIONAL_LOCAL_HASH_SEARCH.md); không kết luận thiếu
trên mọi nguồn hoặc mọi phần cache chưa được đọc.

## Giới hạn chức năng/đối chiếu

API trạng thái local chưa có `mentors`; Sư Đồ hiển thị nhóm trống theo source,
không có dữ liệu/luật sư đồ tự bịa. Enter tìm người và hộp thao tác vẫn nối API
search/dialog hiện có. Chưa ghép đủ đường `addRelation` và
`presentation.playerOptions` của Dark; không tuyên bố popup đó tương đương.
Các luật/UI/gameplay/sự kiện còn chưa xác minh ở M872–M877 vẫn giữ nguyên.

## Kiểm tra

- Full JavaScript345 đạt; staging riêng50 test đạt. Không sửa backend hoặc
  coi fullPython của M875 là một lượt chạy mới M878.
- Baseline public M877 ghi27 chỗ lệch source ở1280×800,1024×768,800×600. Bản
  tích hợp cả ba cỡ đạt: nhóm/state, dữ liệu trống, lọc, scroll/refresh,
  arrows/track wheel/thumb drag, tên/avatar và cấp10/11/36.
- Track wheel34px và viewport wheel bằng `page.mouse.wheel` được thử riêng;
  event wheel giả lập không được dùng làm bằng chứng cuộn tự nhiên.
- Kiểm tra14frame/24fps có tiến triển thời gian, pause/resume giảm chuyển động,
  đổi cấp hủy animation cũ và đóng Friends dọn hiệu ứng. Callback peer được
  thay bằng mock chỉ ghi tham số; không gửi chat, kết bạn, chặn, mời hoặc cấp
  dữ liệu thật. Không page error hay lệnh ghi bị chặn.

Chi tiết/giới hạn fixture tại [QA](QA_M878_FRIEND_TREE.md).

## Phát hành và kiểm tra website

Đã push source/test/tài liệu lên GitHub/master và cập nhật năm tệp frontend
lúc11:06 UTC ngày30/12/2026, sau guard không còn kết nối game/checkpoint mới.
Không restart: game PID32198, cloudflared4392 giữ nguyên. Hai test Python chỉ ở
staging, không đưa vào production. Backup code/SQLite:
`/srv/bb-html5/backups/before-team-m878-release-20261230110651Z`.

Origin/domain khớp5/5 hash và năm gzip đúng nội dung. Bốn ảnh thanh cuộn phụ
thuộc qua domain cũng200 và đúng SHA. Health200, hai dịch vụ RUNNING, log mới
không có ERROR/Traceback.

Browser public đã xác nhận đúng build với `local_ui:false`, không thay code,
catalog hoặc ảnh bằng bản local. Cả ba viewport đạt, không mismatch/page error
hoặc lệnh ghi bị chặn. Track wheel đi34px; wheel thật trên viewport đi tiếp
đến134px, kéo thumb đến189/190; refresh giữ90px. Cấp10/11/36, tiến triển frame,
giảm chuyển động và tháo khung đều đạt; sau teardown không còn external effect.

Tài khoản QA riêng; danh sách và thay đổi cấp chỉ trong bộ nhớ trang. Lượt
refresh dùng phản hồi fixture cục bộ, không tạo quan hệ/mentor thật. Callback
peer chỉ là mock nhận tham số; không gửi chat, yêu cầu bạn, chặn, lời mời hay
thông báo đến người chơi khác.

Ảnh/JSON public: `E:/ToolLo/KiemTien/reports/bangbang-team/m878/friends-public/`.
Bộ sáu PNG trước/sau giữ nguyên bytes/SHA ở workspace điều phối:
`reports/m878-deploy-review/REVIEW.html`. Một số ảnh giữ vị trí scroll90px theo
ca thử; ảnh đầu1280×800 ở đầu danh sách.
