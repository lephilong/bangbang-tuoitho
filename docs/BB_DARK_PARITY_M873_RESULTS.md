# M873 — Shop và thao tác giao diện

Build: `bb-dark-ui-m873-20261229`. Bản frontend, không đổi luật kinh tế hoặc
máy chủ. Trạng thái phát hành sẽ được ghi sau khi kiểm tra website thật.

## Đã sửa

- Trang trí trong Shop không còn ghi mô tả dài vào `lblDesc` không có kích
  thước. Client Dark đang dùng ẩn placeholder này; CharAvatar không có control
  `txtDesc` mà helper chung thử ghi. Giữ nguyên dữ liệu mô tả và các nút Thử/Mua,
  không thêm khung hoặc tooltip. Xem
  [bằng chứng nguồn](DARK_SHOP_COSMETIC_DESCRIPTION_SOURCE_M873.md).
- Account UI cập nhật lại khi `play.busy` thay đổi giữa có/không. Trước đây điều
  kiện dùng Shop đọc trường này nhưng chữ ký render bỏ sót nó, nên trạng thái
  nút có thể chờ một cập nhật không liên quan mới đúng. Thay đổi nội dung nhãn
  busy khi vẫn bận không làm render thừa. Hai kiểm tra chạy method thật đã tái
  hiện lỗi trước sửa và đạt sau sửa.
- Tab hoặc Shift+Tab đóng menu Tiện ích của vòng quay và trả focus về nút mở
  đang nhìn thấy; không để sự kiện Tab tiếp tục chuyển focus ra body. Escape
  và mở/đóng Thể lệ vẫn hoạt động. Đây là vá hành vi của menu hiện có, chưa phải
  chứng minh menu này có thiết kế trùng source Dark.

Không vẽ lại artwork hoặc thay tọa độ component gốc trong đợt này.

## Kiểm tra trước phát hành

- Python: 250 kiểm tra, bỏ qua 1; JavaScript: 336 đạt. Staging riêng: 39 đạt.
- Browser headless riêng ở 1280×800, 1024×768 và 800×600: ba mô tả không còn
  tràn thẻ, tên/ảnh/nút vẫn có, dữ liệu mô tả đầy đủ vẫn được giữ.
- Shop thường ổn định: All/Gift có năm thẻ; offer `998005122` mở được hai loại
  thanh toán, đổi qua lại, xem giá thật rồi hủy. Không cưỡng bức nút hoặc số dư.
- Bộ mua hàng đầy đủ đạt các trường hợp busy/deferred, phản hồi cũ, A→B→A,
  nhấp đúp, giữ Enter, hủy và mô phỏng kết quả chưa rõ. Cosmetics/rank/Guild/Team
  đạt kiểm tra hồi quy ở ba kích thước. Mọi lệnh mua/apply/trang bị thật bằng 0.
- Rà chỉ đọc 40 trạng thái màn hình × ba kích thước, lưu 120 ảnh: sảnh, PvP,
  PvE, gara, cửa hàng, kho, hồ sơ, quân hàm, BXH, Guild, thư, nhiệm vụ, bạn bè,
  boss, Guild War và 23 chế độ sự kiện. Không ghi nhận pageerror, ảnh đang hiển
  thị bị hỏng hoặc control đang hiển thị nằm ngoài viewport trong lượt rà này.
- Lửa trại và Đổi thưởng có placeholder trong lượt chuyển nhanh. Kiểm tra tập
  trung cho thấy cả hai tải đủ trong 5 giây và giữ ổn định đến 30 giây, không
  còn trạng thái loading/pending. Không xác định đây là lỗi treo tải.

Các phép rà chỉ đọc không chứng minh mọi luật hay giao dịch của toàn game đã
đúng. Chưa chạy mua thật, nhận thưởng, quay, đổi/craft, trang bị, tạo/vào/bắt đầu
phòng, ghép trận hoặc mời/join Guild trong đợt kiểm tra này.

## Ba icon còn thiếu và phạm vi nguồn

Chưa bổ sung được đúng icon nhỏ `/icon/item/` của Trăng Sáng (2900009), Bài Ca
Noel (2900012), Chúc Mừng Năm Mới (2900013). Không đổi tên ảnh khác thành icon
gốc. XML và mã AS3 xác minh được tài nguyên xem trước của đúng ba ID qua
`szUrl`, nhưng đó là binding riêng với `szIconPath1` của icon vật phẩm. Xem
[bảng nguồn và hash](DARK_ITEM_ORNATE_SOURCE_M873.md).

Đã kiểm tra tên logic và tên lưu theo fileList trong cây tài nguyên local,
tám ZIP, một 7z, metadata UnityFS và 116 PAK (PAK là tài nguyên Chromium/Electron).
Không tìm thấy ba PNG tương ứng. Cây repository Offline công khai và fileList
xác nhận tên lưu nhưng không có các file đó. Một URL Noel ở bản 43 trả 200 nhưng
chỉ là PNG 1×1, 66 byte, không được tính là icon dùng được.

Một lần đăng nhập bình thường vào Dark bằng thông tin tham khảo đã được cấp
trả HTTP 200 JSON `success=false`, thông báo `Sai tài khoản hoặc mật khẩu.`.
Đã dừng tại đó; chưa lấy được registry vật phẩm của phiên game hiện tại. Các
404 của endpoint asset trực tiếp cũng xảy ra với ảnh đối chứng, nên không dùng
chúng để kết luận bản Dark hiện tại thiếu ảnh.

Frame vòng quay đang mount là `mxml.roulette.VNLuckSoltFrame` 874×640, hash
`31910c67ec6f0fbd3abb5e5a2bd91c06b35b98e53ac27dcd3bb4207e1db2ede4`.
Descriptor không có bộ nút Mua vé/Túi sự kiện/Thể lệ. Chưa có đủ bằng chứng để
thay menu hiện có bằng một UI nguyên gốc tương ứng. Không nhầm với LuckEggActFrame
của tính năng khác.

Các giới hạn M872 về UI mở rương/khôi phục, rank strips, Junxian art, hợp đồng
API Tank/Pet/Lãng Mạn và luật sự kiện chưa xác minh vẫn còn. Không coi toàn game
đã hoàn thiện hoặc giống Dark 100%.

## Bằng chứng và tái chạy

Thư mục bằng chứng local: `E:/ToolLo/KiemTien/reports/bangbang-team/m873/`.
Các bộ `description-baseline`, `description-after`, `normal-shop-stable`,
`wheel-readonly-combined`, `purchase-native-combined`, `cosmetic-rank-combined`,
`surface-audit` và `settled-*.png` ghi lại phạm vi nêu trên.

Harness trong repository: `tests/m873_account_busy_state.mjs`,
`tests/browser_m873_decor_description_baseline.py`,
`tests/browser_m873_normal_shop_stable.py`, `tests/browser_m873_wheel_readonly.py`,
`tests/browser_m873_surface_audit.py` và hai harness Shop/cosmetics M872.
Public QA phải dùng chế độ public-only, kiểm tra đúng build, không override
UI/ảnh/catalog và tiếp tục khóa các lệnh ghi thật.
