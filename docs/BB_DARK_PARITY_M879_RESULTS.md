# M879 — menu Bạn bè gốc, thao tác theo tên và trạng thái tải sự kiện

Build đã triển khai `bb-dark-friends-actions-m879-20261230`, runtime `9abbe96`,
nền M878 `1a5cbb4`. Source/test/tài liệu đã push GitHub; kết quả public bên dưới.

## Giao diện và chức năng

- Thay hộp thao tác Bạn bè tự dựng bằng `FriendsOptionFrame` gốc, menu180×312
  neo cạnh hàng, đúng thứ tự LinkButton, chữ/màu/ảnh/nút Xem, clamp viewport.
  Đối tượng descriptor bằng nguyên bản trong `ui-json.bin`, không chỉ trùng
  chuỗi hash. Component SHA-256 `d64ec1e2dbb2222f112e3cd2e994c5b1c82d6079834a6fadee617b4a9d6ed497`.
- Escape chỉ đóng menu và trả focus về hàng hiện tại kể cả sau refresh; click
  ngoài, thay tài khoản, đóng khung dọn listener và popup. Chặn thao tác trùng
  khi busy/đang chờ biên nhận; giữ cây, scroll và hiệu ứng cấp M878.
- Ô tìm lọc tên cục bộ; Enter/Kết bạn/Sổ đen đi theo luồng tên của source,
  không dựng danh sách kết quả riêng. HTTP `exact=1` là adapter của dự án:
  display-name trim/casefold1–32 ký tự, không fallback ID/tài khoản/substring,
  không tự chọn nếu trùng tên. Tìm chung cũ giữ nguyên. API có cờ chặn của
  chính chủ. Chỉ xóa input khi đúng biên nhận operationId và nội dung chưa đổi.
- Xóa/chặn/bỏ chặn/thêm bạn nối biên nhận local; Chat riêng và Copy dùng
  đường có sẵn. Nút Xem mở hồ sơ công khai sẵn có, kiểm tra account/generation/
  navigation token. Mời Guild chỉ bật khi dữ liệu xác nhận đối tượng chưa có
  Guild/Team, có đội của mình và API hỗ trợ. Tra hồ sơ kiểm tra đúng account_oid;
  phản hồi sai chủ/đến sau khi đóng không bật nút. Sửa cả lỗi nút bật muộn nhưng
  onclick vẫn giữ trạng thái khóa cũ. Không gửi lời mời thật trên production.
- Sửa lỗi có thể tái hiện khi GET sự kiện chậm: hai màn Thể lệ VIP, Quy tắc
  Lửa trại và hai nút mở quà từng đọc dữ liệu undefined. Khóa control phụ thuộc
  dữ liệu lúc đầu; giữ Đóng/đối soát/Làm mới theo đường cũ. Lỗi tải giữ khóa,
  tải lại thành công khôi phục trạng thái trước render luật sở hữu/số dư.
  Không đổi khung/ảnh/tọa độ hoặc phần thưởng. Xem `M879_META_LOADING.md`.

Nguồn và sự khác biệt adapter: `M879_FRIEND_OPTIONS_SOURCE.md`,
`M879_FRIEND_OPTIONS_UI.md`. Ba PNG phụ thuộc menu đã có sẵn trên website;
GET200 và SHA khớp. Không tạo artwork hoặc alias năm ảnh đang thiếu.

## Rà source theo toàn bộ nhóm tính năng

`M879_DARK_CLIENT_RULES_INDEX.md` ghi hash/offset của các điểm vào PvP, PvE,
Guild/Team, rank, Shop, VIP, sự kiện, nhiệm vụ, thư và bạn bè trong client đã
lưu. Đây là chỉ mục nguồn để tiếp tục đối chiếu, không phải khôi phục mọi luật
máy chủ. `M879_FEATURE_READINESS.md` tách tính năng có test, cấu hình riêng và
luật chưa xác minh; không dùng marker tên frame làm bằng chứng nghiệp vụ.

## Kiểm tra trước phát hành

- Python265 tổng cộng,264 đạt và1 bỏ qua; JavaScript348/348 đạt.
- Staging60/60 đạt. Sau phát hiện PID cũ vẫn giữ cổng staging, sửa helper để
  kiểm tra chủ cổng3301/49120, chỉ dừng đúng app staging, đặt BB_DATABASE riêng
  và kiểm tra health instance của tiến trình mới. Lượt staging cuối có đúng
  instance/PID20807; không dùng health200 của tiến trình cũ làm nghiệm thu.
- HTTP thật trên staging, hai tài khoản QA: tra tên đầy đủ/không nhận substring,
  thêm bạn, gửi lại cùng biên nhận, xung đột operationId, chặn/xóa bạn, từ chối
  thêm khi bị chặn, bỏ chặn và xóa. Chủ khác giữ nguyên; hash worlds của cả hai
  không đổi sau các thao tác. Không ghi production trong kịch bản này.
- Menu native đã có baseline đỏ riêng và bản candidate xanh ở ba kích thước.
  Adapter quan hệ/Guild được thay bằng callback ghi tham số; dữ liệu quan hệ/
  Guild/cấp là fixture, không gửi chat/kết bạn/chặn/mời/nhận quà thật.
- Root kiểm tra hồ sơ thật: ba kích thước mở từ nút Xem tới account_oid của một
  tài khoản QA khác bằng API public thật, không chỉ callback mock. Cây/header/
  scroll/level M878 hồi quy ba kích thước đạt. Meta tải chậm15 ca và503→retry
  thêm1 ca đạt,0 page error/yêu cầu ghi. Bộ UI tích hợp cuối trên main đúng build
  M879 cũng đạt ba kích thước (`friends-options-main-final`).
- Rà public40 màn×3 cỡ không có page error/ảnh hỏng nhưng có snapshot còn tải;
  không coi toàn bộ lượt đó là nghiệp vụ đã pass. Kiểm tra riêng bảy panel
  đợi dữ liệu thật xác nhận placeholder không tồn tại dai dẳng. Cảnh báo máy
  dò về nội dung trong vùng scroll/ellipsis không được tự coi là lỗi bố cục.

Artifact: `E:/ToolLo/KiemTien/reports/bangbang-team/m879/`.
Các script `browser_m879_friends_options.py`, `browser_m879_meta_loading.py`,
`browser_m879_friend_profile.py` chạy browser headless riêng. Harness local
phục vụ cả index checkout; mỗi viewport dựng controller mới sau ca đổi account
có chủ đích, không hồi sinh controller đã được lifecycle hủy đúng.

## Còn thiếu/chưa xác minh

- Ba icon2900009/2900012/2900013, SVIP6 lớn và PNG strip Kim Cương vẫn chưa có
  bytes đúng nguồn. M876 Kim Cương chọn vẫn dùng Flash gốc40frame/24fps;
  không gọi đó là PNG Dark được khôi phục. M879 không lặp lại scan cũ rồi tính
  thành nguồn mới hoặc dùng ảnh thay thế.
- Sư Đồ không có dữ liệu/luật/API local; source nút Bái Sư hiện có handler null.
  Quan sát trận chưa có route được hỗ trợ nên khóa. Có khác biệt adapter HTTP
  với protocol701/702 và chưa xác minh cách server Dark phân giải tên.
- Xác suất/pool/lịch và thưởng sự kiện có cấu hình riêng vẫn ghi riêng. Chưa
  có toàn bộ luật matchmaking, PvE/Guild, cấp/gia hạn VIP máy chủ Dark; map130/
  wave/AI Santa giữ giới hạn đã ghi, không chặn tiến độ các chức năng chính.

## Phát hành

Đã push runtime `9abbe96` lên GitHub/master rồi triển khai9 tệp runtime
(2 server,7 frontend);3 tệp Python test chỉ dùng staging. Guard không có người/
checkpoint mới được kiểm tra trước backup và ngay trước dừng game. Backup:
`/srv/bb-html5/backups/before-team-m879-release-20261230150450Z`.
Một lần restart nạp endpoint mới: game PID23035, cloudflared PID4392 giữ nguyên.

Origin9/9 SHA, domain7/7 SHA và7 gzip đúng bytes. Bảy ảnh phụ thuộc thanh cuộn/
menu đều GET200/SHA khớp. Health200, hai dịch vụ RUNNING, lượt kiểm tra log sau
restart không có ERROR/Traceback mới. Xác minh thêm6 URL thực được HTML chọn
(4 module đổi, app và boot CSS), cả identity/gzip12/12 khớp; không chỉ thêm query
verify khác URL người chơi đang dùng.

HTTP public: exact lookup từ chối tên chỉ là prefix trong khi generic search
vẫn có kết quả, cùng đúng profileId, trả own-block flag; chưa đăng nhập trả401.
Không gọi hành động quan hệ thật ở production.

Public cuối không override code/catalog/ảnh: menu3 kích thước đạt,0 lỗi kiểm
tra/page error/yêu cầu ghi (`friends-options-public-final`). Meta tải chậm/
503→retry16/16 đạt (`meta-loading-public`). Hồ sơ thật qua nút Xem3/3 kích thước
đạt (`friend-profile-public-probe`), đúng account_oid, popup được tháo. Browser
ghi actual app/m8_ui/m833 URL và SHA khớp local, không dựa riêng GET ngoài browser.
Đây xác nhận điều hướng/đúng hồ sơ, không phải đối chiếu mọi nhãn/khối hồ sơ.
Rà thêm active `qw` và renderer local chưa thấy binding nhãn hồ sơ khác source;
11 PNG nhãn hiện có qua URL public trả200, đúng SHA/kích thước theo catalog
(`release/profile-label-assets.json`). Không coi catalog/hash bằng nhau là phép
so pixel của toàn bộ hồ sơ hoặc tự thay nhãn bằng chữ/ảnh mới. Đây không phải
năm tài nguyên còn thiếu được khôi phục.

Giữ riêng kết quả public đầu có nút Xem bị khóa và một lượt probe bị timeout
trước m8-pvp sẵn sàng. Không có đủ snapshot/module bytes của các lượt đó để
kết luận nguyên nhân, không gọi đó là lỗi cache đã sửa. Đã thêm chụp state/hash
vào harness; lượt đầy đủ cuối và probe độc lập sau đó đạt mà không đổi runtime.
Các sự cố khởi động không liên tục vẫn cần theo dõi; không tuyên bố đã hết mọi
lỗi tải hoặc mọi giao diện. Xem `M879_FRIENDS_OPTIONS_PUBLIC_QA.md`.

Sáu PNG review giữ nguyên bytes/SHA trong workspace điều phối:
`reports/m879-deploy-review/REVIEW.html`. Ảnh menu dùng fixture quan hệ/Guild;
ảnh hồ sơ đọc dữ liệu công khai thật của QA. Không gửi chat, kết bạn, chặn, mời,
mua, nhận thưởng hoặc cấp dữ liệu thật trong browser public.
