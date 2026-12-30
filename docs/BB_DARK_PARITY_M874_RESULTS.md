# M874 — Dữ liệu VIP theo chủ sở hữu và BXH Guild/Team gốc Dark

Build: `bb-dark-guild-vip-m874-20261230`. Runtime commit `dc0edf4` đã lên GitHub
và website. Nền phát hành trước: `5f2569a` / M873.

## Các lỗi đã tái hiện và sửa

- Guild/Team trả các trường VIP của trưởng nhóm và hội viên bằng 0. Đã nối
  danh sách, chi tiết, hội viên và hồ sơ công khai vào cùng các trường thời hạn,
  điểm VIP của đúng nhân vật. Mã phòng `vip_level` không được dùng như quyền VIP.
- Phản biện độc lập phát hiện fallback từ frame nhân vật mẫu cũng có thể áp
  nhầm sang nhân vật khác khi thiếu trường VIP. Đã giới hạn fallback này cho
  nhân vật legacy `storage.PROFILE_ID`; nhân vật khác thiếu dữ liệu có giá trị 0.
  Giá trị đã lưu, kể cả 0 hoặc đã hết hạn, được giữ nguyên. Không cấp hay ghi đè
  quyền VIP, không đổi ví hoặc vật phẩm.
- Gói S1016 lúc đăng nhập và lúc cập nhật EXP từng giữ nguyên ba giá trị VIP
  từ frame mẫu. Cả hai nay ghi đúng dữ liệu chủ sở hữu tại offset body 6/46/68.
  Điều kiện dùng vòng quay VIP cũng đọc cùng dữ liệu. Nhân vật mới không còn
  được xem như có quyền VIP chỉ vì frame mẫu có VIP.
- BXH Guild/Team thêm lại huy hiệu nhỏ đúng source `Vn`/`super/SVn`, dùng bảng
  điểm và đồng hồ server. VIP hết hạn không có huy hiệu. Guild theo thứ tự ảnh
  cấp → tên → VIP; Team theo thứ tự VIP → tên. Ảnh cấp Guild dùng chính rule
  nguồn rộng 43px, không dùng nguyên chiều rộng bitmap 80px.
- Guild thêm ảnh thứ hạng và nút Xem từ đúng tài nguyên hiện có, giữ thao tác
  xem chi tiết và nhãn truy cập. Chỉ dùng ảnh khi nguồn resolve được.

Nguồn là client Dark đã lưu SHA-256
`920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`,
các hàm `gw`, `lv`, `Tr`; stylesheet SHA-256
`aa6ea5c91c2fe6df00c8c4da718328599b444e14a3ae096c0b11a99912140abd`.
Mã nguồn CSS sửa trong `m82_leaderboard.css`, bundle được tạo bằng builder.
Không dựng bố cục hoặc artwork thay thế.

## Kiểm tra

- Sáu kiểm tra Python tập trung: lỗi thực tế trước sửa, đạt sau sửa. Bao gồm
  đúng chủ sở hữu, legacy fallback, 0 đã lưu, thời hạn hết, đội chưa có trưởng,
  byte S1016 đăng nhập/cập nhật và điều kiện quay VIP. Bằng chứng đỏ:
  `m874/checks/vip-owner-before.log`.
- Full Python 256 kiểm tra, bỏ qua 1; JavaScript 336 đạt. Kiểm tra builder CSS
  thật đạt. Staging riêng đạt 46 kiểm tra, gồm kiểm tra VIP với SQLite tạm.
- Fixture browser dùng đúng renderer và ảnh đã tải từ website, hàng VIP thường,
  hết hạn và SVIP ở cả ba kích thước 1280×800, 1024×768, 800×600. So sánh với
  source và lưu ảnh trước/sau. Đây là fixture ở bộ nhớ page, không phải cấp
  quyền VIP cho tài khoản trên production. Xem
  [phạm vi QA](BB_DARK_PARITY_M874_QA.md).

## Ba icon và những phần chưa xác minh

Chưa tìm được đúng PNG nhỏ của 2900009 Trăng Sáng, 2900012 Bài Ca Noel và
2900013 Chúc Mừng Năm Mới. Đã parse lại XML để xác nhận tên lưu Noel đúng là
`d90e5523...`, sửa lỗi ghi chép `d90e5525...`. Các URL trả PNG 1×1 lỗi không được
coi là tài nguyên dùng được. Đã kiểm tra thêm hai reference được cung cấp:
Unitglobal chuyển về login; CF4VN trả cùng một placeholder lỗi cho cả target và
ảnh đối chứng. Không thử lại mật khẩu hoặc vượt bảo vệ. Chi tiết đường dẫn,
hash và từng nguồn tại [bảng chứng cứ](DARK_ITEM_ICON_MAPPING_M874.md).

Ảnh xem trước của ba vật phẩm tồn tại nhưng là binding khác icon nhỏ, không
được đổi tên để giả thành PNG còn thiếu. Registry hiện tại trong phiên Dark
chưa đọc được vì lần đăng nhập được cấp trước đó bị từ chối.

Sự khác nhau giữa màn Guild thành viên của tài khoản tham khảo và danh bạ Guild
của QA mới là khác điều kiện tài khoản; không sửa route theo ảnh không cùng
trạng thái. VIP/loading template được kiểm tra lại sau tải và không phải lỗi
treo ổn định. Chưa xác minh giao dịch mua VIP tiền thật, quy tắc cấp/gia hạn VIP,
toàn bộ luật sự kiện, API rank Tank/Pet/Lãng Mạn hoặc mọi luồng Guild/PvE/PvP.
Các giới hạn M872/M873 vẫn được giữ. Đây không phải xác nhận toàn game xong 100%.

M874 đồng bộ ba trường điểm/thời hạn VIP chính; chưa xác minh quy trình tích
điểm trong ngày và các thông báo S1049 do server phát trong tương lai. Kiểm tra
metadata capture trên production hiện có một S1016 và không có S1049 để replay.

## Phát hành

Đã push runtime `dc0edf4` lên `origin/master` và triển khai chín file (năm server,
bốn frontend). Hai tệp test chỉ được đưa vào staging, không deploy production.
Đã kiểm tra không còn kết nối native của người chơi hoặc checkpoint trận mới,
backup SQLite/code tại
`/srv/bb-html5/backups/before-team-m874-release-20261230042216Z`, rồi khởi động lại
game một lần để nạp mã Python. PID mới 26819; `bangbang-game` và `cloudflared`
RUNNING, health 200.

Origin khớp 9/9 SHA-256; domain công khai khớp 4/4 file frontend và cả bốn gzip
giải nén đúng bytes. Chỉ chuẩn hóa dòng Cloudflare Insights đã xác định trong
HTML; không bỏ qua khác biệt khác. Đoạn log sau restart không có ERROR/Traceback.
Browser public sau phát hành đạt đúng build M874, không override UI/ảnh/catalog:

- Guild/Team × ba kích thước: trạng thái VIP thường/hết hạn/SVIP, thứ tự huy
  hiệu, ảnh cấp 43px, ảnh hạng 1–5 và nút Xem đúng tài nguyên nguồn. Các hàng
  này là fixture tạm ở cache page; không cấp VIP hoặc sửa tài khoản production.
- Hồ sơ nhân vật QA mới đọc qua `observechar.php` có ba trường VIP 0/0/0, khớp
  ba trường tương ứng của S1016 thực sự nhận khi đăng nhập. Không lấy dữ liệu
  của nhân vật mẫu làm quyền cho tài khoản này.
- Không có pageerror hoặc yêu cầu ghi bị chặn. Không mua/apply/trang bị/quay/
  nhận thưởng/join hoặc bắt đầu trận trong lượt này. Browser được đóng sau kiểm tra.

Bằng chứng public: `E:/ToolLo/KiemTien/reports/bangbang-team/m874/guild-vip-public/`.
Ảnh trước/sau và ảnh thật theo chế độ tài khoản có trong báo cáo local
`reports/m874-deploy-review/REVIEW.html` của workspace điều phối, sáu PNG nguyên vẹn.
