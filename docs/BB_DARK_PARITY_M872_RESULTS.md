# M872 — Shop gốc Dark và sửa bảng xếp hạng

Ngày 29/12/2026. Build: `bb-dark-native-ui-m872-20261229`.
Đây là bản frontend; không thay luật kinh tế, giao dịch hay tiến trình máy chủ.
Đã đẩy source lên GitHub, triển khai và kiểm tra lại website thật.

## Phần đã ghép và sửa

- Cửa hàng thường dùng đúng `ItemBuyAskFrame` 398×498 thay hộp mua tự ghép
  650×530. Nút đóng dùng ảnh gốc 24×24; toàn hộp kế thừa tỷ lệ sân khấu một lần.
  Số lượng, tăng/giảm, loại tiền, tên hàng và tổng tiền nối vào control gốc.
- Giữ giao dịch prepare → xác nhận → apply hiện có. Đổi số lượng/loại tiền bỏ
  báo giá cũ. Nhấp đúp hoặc giữ Enter khi xem giá không tự thành lệnh mua. Rời
  trang rồi quay lại không mở hộp cũ khi catalog/phản hồi đến muộn. Kết quả chưa
  rõ vẫn đi qua bước kiểm tra lại, không gửi mua lặp.
- Hai danh mục Avatar/Phông nền dùng `CharAvatarGoodsFrame` gốc 250×380, với
  nút Thử/Mua của component. Giữ thử đồ và trang bị hiện có. Hộp xác nhận dùng
  `ItemBuyAskFrame`, mua một món vĩnh viễn qua C250 hiện có; không tạo báo giá giả.
- Hộp mua trang phục dùng biểu tượng nhỏ từ `garage.items[itemId].icon` đúng
  cách client Dark tra dữ liệu. Ảnh chân dung/trang trí lớn chỉ dùng cho thẻ xem
  trước; sửa lỗi nó tràn lên tên, số lượng và giá. Dòng số dư không còn lặp.
- Bảng rank có `data-rank-kind`, bốn tiêu đề ảnh gốc, danh sách bắt đầu tại
  (427,138), rộng 411px; lưới rank là 70/195/101/45.
- Bảng Guild trả về đúng thứ tự hạng/tên/chủ Guild/số thành viên/cấp/tổng cấp
  đội, bỏ cột Quỹ sai. Lưới gốc là 80/200/200/80/80/88/49. Team giữ nguồn dữ liệu
  đang có. CSS sửa tại stylesheet nguồn rồi tạo lại bundle bằng builder.

Không vẽ lại artwork, nút hoặc nền. Nguồn/hashes và adapter được mô tả trong
[DARK_PURCHASE_SOURCE_M872.md](DARK_PURCHASE_SOURCE_M872.md). Catalog mua có bảy
component nguyên gốc và 43 PNG, 97.272 byte. Bộ nạp kiểm tra SHA-256, dùng chung
một yêu cầu tải và cho phép thử lại sau dữ liệu hỏng. Công cụ chuẩn hóa PNG chỉ
đóng gói lại scanline nguyên vẹn khi toàn file khớp hash nguồn.

## Kiểm tra

- Python cuối bản: 250 bài đạt, bỏ qua 1; JavaScript: 334 bài đạt.
- Browser headless riêng tại 1280×800, 1024×768, 800×600: cửa hàng thường sáu
  thẻ; Avatar và Phông nền ba thẻ mỗi danh mục. Ảnh/control vừa khung, không
  chồng thẻ. Hộp mua đúng kích thước nguồn sau tỷ lệ sân khấu.
- Đã kiểm tra nút đóng, Escape, Tab tới control nhìn thấy, trả focus, số lượng
  không hợp lệ, hai phương thức thanh toán thật và bỏ báo giá khi thay lựa chọn.
  Có thử phản hồi muộn, A → B → A, nhấp đúp, giữ Enter và mô phỏng kết quả mơ hồ.
- Kiểm tra cột Guild/Team bằng dữ liệu thật; bốn ảnh tiêu đề rank tải đủ và nằm
  trong đúng cột ở ba kích thước. Không phát hiện lỗi JavaScript trong lượt QA.
- Mọi bộ đếm mua/apply/trang bị thật trong browser bằng 0. Chỉ xem trước và hủy;
  nhánh kết quả mơ hồ dùng mock trong page, không trừ tiền người dùng.
- Rà đủ 65 món trang phục: 62 biểu tượng nhỏ được ánh xạ và cả 62 URL hiện trên
  website trả 200, bytes đúng SHA-256. Ba biểu tượng còn thiếu được nêu dưới đây.

Bằng chứng cục bộ nằm trong
`E:/ToolLo/KiemTien/reports/bangbang-team/m872/`: `purchase-ui/`,
`cosmetic-ui-after-fix/`, `checks/` và `release/`. Harness tái chạy:
`tests/browser_dark_shop_native.py`, `tests/browser_m872_cosmetic_native.py`.

## Những phần chưa hoàn tất hoặc chưa xác minh

- Chưa có đúng ba icon nhỏ của Trăng Sáng (2900009), Bài Ca Noel (2900012),
  Chúc Mừng Năm Mới (2900013). Không thay bằng ảnh khác cùng tên ở thư mục khác.
  Thẻ và chức năng mua vẫn còn; hộp mua ghi rõ thiếu biểu tượng gốc. Chi tiết tại
  [DARK_COSMETIC_ICON_GAPS_M872.md](DARK_COSMETIC_ICON_GAPS_M872.md).
- Hộp mở rương/khôi phục vẫn dùng giao diện hiện có. Đợt này không xác minh xác
  suất thưởng, lịch sự kiện, map130 hoặc AI Santa.
- Bảng xếp hạng vẫn có bốn mục có API thật: rank, quân hàm, Guild và Team.
  Tank/Pet thiếu hợp đồng xếp hạng; Lãng Mạn không có truy vấn trong client gốc.
  Chưa ghép hoạt ảnh rankStrips, chưa xác minh đúng icon Junxian theo đường dẫn
  Dark; dữ liệu VIP của trưởng Guild/Team hiện là placeholder phía server.
- Panel tìm trận/lịch sử rank hiện có chưa được chứng minh có cùng màn hình
  trong source Dark. Không xóa chức năng đó khi chưa có bản thay thế xác minh.
- Danh mục khung SWF rank không phải màn hình leaderboard HTML đang chạy của
  Dark. Đã sửa tài liệu đối chiếu; không ghép các khung không được client dùng.
  Xem [nguồn UI đang chạy](DARK_ACTIVE_RANK_SOURCE_M872.md) và
  [hợp đồng dữ liệu](DARK_ACTIVE_RANK_API_M872.md).

Đợt này không phải xác nhận toàn bộ game đã giống Dark hoặc hoàn thành 100%.

## Phát hành

Source phát hành: commit `5085053` trên `origin/master`; các commit ghi bằng
chứng QA sau đó không đổi runtime. Đã triển khai 56 file frontend, gồm 43 PNG,
catalog, chín module JS, stylesheet nguồn/bundle và index ghi cuối. Cả 56 hash
tại origin và domain công khai đều đúng; 12 gzip sidecar giải nén đúng bytes.
HTML công khai chỉ được chuẩn hóa đúng dòng Cloudflare Insights đã xác định.

Staging riêng đạt 39 kiểm tra; không dùng bộ 39 này để thay cho 250 bài local.
Triển khai có kiểm tra không còn kết nối game và checkpoint trận mới, backup
SQLite/code, ghi file nguyên tử và cơ chế rollback. Backup:
`/srv/bb-html5/backups/before-team-m872-release-20261229034710Z`.
Không restart game. `bangbang-game` và `cloudflared` RUNNING, health 200; không có
ERROR/Traceback mới trong log được theo dõi ở lần kiểm tra sau triển khai.

Hai bộ browser chạy lại ở chế độ public-only: build meta đúng M872, số override
UI/ảnh/catalog bằng 0, không có pageerror hay yêu cầu ghi HTTP bị chặn. Shop
thường đạt xem giá/hủy, quantity, keyboard/gesture/race/reconcile
mock và quét thêm Đề cử/Tank/Skin/Xu Khóa. Avatar/Phông nền, rank/Guild/Team đạt
ở ba kích thước; cả ba món thiếu ảnh mở đúng hộp mua có thông báo, không có ảnh
giả. Bộ đếm apply/purchase/equip thật đều bằng 0. Bằng chứng cuối nằm tại
`purchase-ui-public/` và `cosmetic-ui-public/` trong thư mục M872.

Giới hạn public: offer hai phương thức thanh toán `998005122` bị vô hiệu trong
phiên tài khoản QA live, nên chưa mở được chính dialog đó để đổi cả hai lựa
chọn trên website. Không bật cưỡng bức nút hoặc sửa số dư. Luồng đổi lựa chọn đã
được kiểm tra trong lượt local trước triển khai; offer khác trên website đã xem
giá/hủy thật. Trường `catalogPin` trong metadata browser để null khi không quan
sát được URL resource tương ứng; hash catalog được xác minh trong bộ 56 file,
không điền giả dữ liệu quan sát.

Bộ kiểm thử public đã được sửa để quay lại Shop sau tình huống cố ý chuyển sang
gara chờ phản hồi muộn; lỗi gọi `loadSection` trên controller gara là lỗi bước
chạy kiểm thử, không phải lỗi runtime cần vá sản phẩm.
