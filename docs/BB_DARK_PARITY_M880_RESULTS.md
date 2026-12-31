# M880 — UI gốc sự kiện, tìm phòng và sửa mất kết nối sảnh

Đã triển khai build `bb-dark-activities-rooms-m880-20261230`, runtime
`417612f`, nền M879 `15bc89a`, lên GitHub và
https://bangbang.goltong.io.vn/html5/. Các commit kiểm thử/tài liệu sau runtime
không thay bytes của máy chủ hoặc frontend đã phát hành.

## Thay đổi đã hoàn tất trong đợt này

- Trung tâm sự kiện dùng `ActivityCenterFrame` 812×512 và item184×77 gốc,
  trả lại danh sách, thanh cuộn, nội dung, phần thưởng và nút đi gốc thay panel
  thẻ/filter tự dựng. Giữ23 đường local hiện có; ghi rõ luật thử nghiệm trong
  vùng mô tả gốc. Dịch đúng tên quà2009038, bỏ viền focus thừa quanh root.
- Hộp tìm phòng dùng `FindRoomFrame` 358×258, đúng ảnh/chữ/khung/tọa độ nguồn;
  thêm3 PNG có hash gốc từ thư mục tài nguyên đã có. Giữ mật khẩu chuỗi16 ký
  tự và lệnh JSON hiện hành của dự án, không áp quy tắc nhập số của bản gốc
  lên API này. Dọn ô mật khẩu, observer và modal khi đóng/đổi scope/chuyển màn.
- Tái hiện và sửa lỗi sảnh PvP ngắt GATE: native607 truyền keyword
  `password` mà serializer thật không nhận. Test dùng chính serializer sản
  xuất đỏ trước sửa, xanh sau sửa cho cả phòng mở và khóa. Không thêm byte
  password vào RoomInfo, không đổi cách lưu/kiểm tra mật khẩu hay rate limit.
- Khi hàng phòng native chưa có metadata khóa, phản hồi xác thực
  `password_required` mở khung gốc đã điền mã phòng. Account/generation/màn/
  token vẫn phải đúng; các lỗi khác không bị nuốt. Đã vào phòng thật từ luồng
  này trên staging, không chỉ kiểm tra hình hoặc gọi API riêng.

Nguồn và adapter: `M880_ACTIVE_DARK_UI_GAPS.md`,
`M880_ACTIVITY_CENTER_NATIVE.md`, `M880_FIND_ROOM_NATIVE.md`,
`M880_HALL_PASSWORD_FIX.md`. Không tự vẽ artwork hoặc dùng ảnh gần giống.

## Kiểm tra chức năng và hình ảnh

- Python266 tổng:265 đạt,1 bỏ qua. JavaScript348/348 đạt. Staging61/61 đạt,
  gồm phép thử mới qua ranh giới GATE và serializer thật.
- Hai tài khoản staging riêng: PvE tổ đội tạo phòng khóa, mời, từ chối mật
  khẩu sai/cũ, nhận mật khẩu mới, xóa khóa, sẵn sàng, chọn/xác nhận tank,
  vào scene cả hai rồi rời về sảnh. Không nhận thưởng/kết quả production.
- Luồng PvP staging qua giao diện thật: hàng phòng → yêu cầu mật khẩu →
  Find gốc → sai/đúng mật khẩu → vào phòng; chủ đổi/xóa khóa qua hộp hiện có,
  thành viên giữ nguyên và cả hai rời an toàn.
- Find fixture ba cỡ1280×800,1024×768,800×600: đúng4 control nguồn, sai số
  dưới0,00004 CSS pixel; không bị cắt. Gõ thật kiểm tra16 ký tự, mã6 số,
  pending/chống gửi trùng, Tab/Shift-Tab/Escape/focus, scope và xóa mật khẩu
  đều đạt. Bài kiểm tra có điều kiện pass thật và exit status khi lỗi.
- Activity tích hợp và public: cả23 mục chọn được ở cả3 cỡ; nút đi kiểm tra
  bằng callback capture, gồm thiếu cấp, đang trong trận, thiếu clock rank và
  xem chi tiết ngoài lịch. Sai số native list/detail/go tối đa1 CSS pixel,
  không raw CJK, không ảnh hỏng hoặc page exception.
- Find trên website thật: HTML/module/catalog/21 ảnh từ website, không
  override UI;3 cỡ đều đạt, hình học dưới0,00004 pixel, lỗi JS0, room writes0.
  Mã thiếu bị chặn trước request. Không join/tạo phòng/mua/nhận quà hoặc gửi
  chat trên production; chỉ tạo tài khoản QA tạm để xem UI.

Chi tiết ở `M880_ROOM_ACCESS_QA.md`, `M880_ACTIVITY_CENTER_QA.md`,
`M880_TEAM_PVE_STAGING_QA.md`. Các lượt đầu lỗi harness/transport được giữ;
không tính chúng là pass. Riêng lỗi local-network của document bị intercept
được sửa bằng cách tải HTML thật, không tắt bảo vệ trình duyệt.

## Bằng chứng triển khai

Backup DB/code trước cập nhật:
`/srv/bb-html5/backups/before-team-m880-release-20261231004227Z`.
Cả hai guard không có kết nối người chơi/checkpoint gần đây đã qua trước
backup và ngay trước restart. Phát hành10 file runtime:1 máy chủ và9 frontend;
4 file test chỉ đưa lên staging. Không migration. Máy chủ restart một lần;
game PID25603, cloudflared4392 giữ nguyên.

- Origin10 file đúng hash; public9 file đúng hash, gzip6 file đúng body.
- 37 ảnh phụ thuộc đúng hash;10 URL thực do HTML/import map chọn, mỗi URL
  kiểm tra identity/gzip,20/20 đúng body. Không chỉ GET một URL nonce tự đặt.
- HTTP health200, hai service RUNNING; kiểm tra sau toàn bộ browser QA vẫn
  không có ERROR/Traceback mới, log không bị truncate/rotate ở lượt này.

Manifest/log/JSON ở `E:\ToolLo\KiemTien\reports\bangbang-team\m880\release`.
Ảnh public ở `activity-go-public-verified` và `room-public-final`; ảnh staging
giao diện thật ở `native-find-staging-final`. Gallery6 PNG không chỉnh sửa và
manifest SHA ở thư mục cuộc trò chuyện `reports/m880-deploy-review/REVIEW.html`.
Ảnh nhập mã123 cố ý kiểm tra thông báo thiếu6 số, không phải lỗi máy chủ.

## Phần còn thiếu hoặc chưa xác minh

Chưa thể gọi toàn game tương đương Dark. Hộp **sửa** mật khẩu vẫn giữ UI local
vì thiếu đúng glyph xóa SHA `4d1601d…`;28.167 PNG đã quét không có bản khớp.
Không thay bằng file cùng tên khác revision. Năm ảnh cũ còn thiếu:3 icon nhỏ,
SVIP6 lớn, PNG strip Kim Cương; Flash gốc hiện có không được gọi là PNG strip.

PvE finder type4 của Dark chưa có hợp đồng list/join/watch tương ứng với
`team_pve` type3/map201. Active Dark client chỉ chứng minh3 đường sự kiện trực
tiếp;20 đường local còn lại giữ cấu hình/thể lệ riêng được công bố. Mua lại/quà
Guild, nạp/gia hạn VIP, odds/pool/thưởng server ẩn, map130 và wave/AI Santa
vẫn theo mức bằng chứng trong `M880_FEATURE_READINESS.md`.

M880 không thay luật cửa hàng/Guild hoặc tuyên bố kiểm thử production mọi
phần thưởng, trận5v5 đủ10 người thật hay mọi hiệu ứng tank. Một HTTP400 chat
poll được giữ trong báo cáo staging, chưa quy kết là lỗi phòng; không tuyên
bố toàn bộ network/console của game đều sạch.
