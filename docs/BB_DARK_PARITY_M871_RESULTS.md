# M871: UI gốc Dark, giao thức VIP/Guild và kiểm tra quyết toán PvE

Ngày làm việc: 29/12/2026. Tiêu chí UI tại
[DARK_UI_SOURCE_POLICY.md](DARK_UI_SOURCE_POLICY.md): dùng component, descriptor và
ảnh gốc; chỉ viết lớp nối dữ liệu/API. Không tự thiết kế giao diện thay thế.

## Các thay đổi đã được review

- Bổ sung S1049 `vipUpdated` theo decoder Dark: sáu trường u32 theo thứ tự gốc.
  Reducer cập nhật đúng bốn trường mà client gốc dùng; hai trường thời gian cộng
  thêm chỉ nằm trong packet. S1016 vẫn giữ trường tương ứng ở dạng u16.
- Bổ sung S1509 thông báo một hội viên, dùng cùng cấu trúc buddy gốc như S1508.
  S1509 gộp một bản ghi vào state mà không xóa các hội viên khác. Có phép thử gói
  thiếu byte và phản hồi đến muộn từ phiên đăng nhập cũ.
- S1508 vẫn thay danh sách bằng snapshot đầy đủ vì server dự án gửi toàn bộ danh
  sách hội viên ở gói này. Đây là lựa chọn tương thích server hiện có; reducer
  Dark gộp các bản ghi cho cả S1508 lẫn S1509.
- Thêm kiểm tra quyết toán PvE qua `_persist_many`, `team_pve`, phần thưởng, ví,
  EXP và kho thật trên SQLite cô lập. Phép thử commit lỗi bắt đầu từ lượt chơi đã
  được ghi nhận trong giao dịch trước, đúng thứ tự tạo trận thực tế. Rollback giữ
  nguyên lượt chờ quyết toán; thử lại trả thưởng một lần cho mỗi người đủ điều kiện.
- Không tìm thấy lỗi nhân đôi EXP theo giả thuyết ban đầu, nên không ép sửa mã
  chạy game để tạo ra một bản vá không cần thiết.

## Nguồn UI đã lấy được

Từ tài nguyên tĩnh công khai của Dark, đã tải descriptor `ui.json` và lưu bản
nguyên vẹn cùng manifest URL, dung lượng, SHA-256. SHA-256:
`8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`.
Hash này trùng nguồn ghi trong catalog native hiện có của dự án.

Manifest và các bản tải gốc được lưu tại
`E:/ToolLo/KiemTien/reports/bangbang-team/m871/dark-ui-source/`.
Pilot UI của đợt này thay các thẻ hàng tự dựng trong cửa hàng thường bằng sáu
component nguồn, với 26 PNG nguyên gốc, tổng 61.814 byte. Mỗi ảnh có URL gói tải
hoặc vị trí trong assets.bin, hash, kích thước và đường dẫn đích trong catalog.
Chi tiết tại [BB_DARK_SHOP_NATIVE_SOURCE_M871.md](BB_DARK_SHOP_NATIVE_SOURCE_M871.md).

Binding tên, ảnh, tiền, nút mua và nhãn NEW lấy theo class Shop gốc. Không suy ra
NEW từ thứ tự hàng; offer phải có cờ rõ ràng. Giữ bước xem trước, hủy và xác nhận
giao dịch hiện có. Ô mô tả được giới hạn trong khung 116×41 của descriptor để dữ
liệu local dài không tràn sang giá; đây là điều chỉnh renderer, không đổi hình,
màu, font hay tọa độ. Renderer được dọn qua lifecycle hiện có khi đổi panel.

Đã sửa lỗi lần tải catalog đầu tiên chưa render lại vì dùng nhầm thuộc tính
`screen` thay cho `section` của account controller. Catalog được kiểm tra hash
và dùng chung một lần tải cho các bên gọi đồng thời.

## Kiểm tra tích hợp

- Python cuối đợt: 248 kiểm tra, đạt, bỏ qua 1.
- JavaScript cuối đợt: 331 kiểm tra, đạt; có kiểm tra loader thật, cache dùng chung và từ
  chối bytes catalog không đúng pin, bên cạnh kiểm tra nguồn/ảnh.
- Browser headless với tài khoản QA riêng: trước/sau tại 1280×800, 1024×768,
  800×600. Sáu thẻ có tên, ảnh, giá và ID đúng; ảnh tải đủ, nút không bị cắt hoặc
  chồng. Bấm nút mua mở một hộp thoại; xem trước gọi prepare một lần; hủy đóng
  lại. Số lệnh apply/purchase bằng 0, không lỗi JavaScript.
- CSS runtime được tạo lại bằng builder thật và không thay đổi so với M870.
- Harness lặp lại: tests/browser_dark_shop_native.py. Chế độ
  BB_SHOP_PUBLIC_ONLY=1 kiểm tra website thực, không dùng override UI cục bộ.

## Phát hành

Đã phát hành frontend `bb-dark-original-shop-m871-20261229a`. Có 33 file frontend
trong bản kiểm tra cuối, gồm JS, catalog, 26 PNG và index ghi cuối. Hai lần cập
nhật frontend không restart game. Backup lần đầu:
`/srv/bb-html5/backups/before-team-m871-release-20261229014942Z`; lần sửa cache/
currency: `/srv/bb-html5/backups/before-team-m871a-release-20261229020043Z`.

Lần kiểm tra đầu dùng URL có query xác minh hash nên bỏ sót phản hồi 404 đã bị
CDN cache tại URL ảnh trần từ trước khi deploy. Đã xác minh cùng ảnh: URL trần
trả 404/CF HIT với Age hơn 1.200 giây, còn URL query trả 200 và đúng bytes. Bản
M871a gắn phiên bản SHA vào 20 URL ảnh runtime mới để bỏ cache lỗi. PNG giữ nguyên
bytes; catalog và JS pin được cập nhật đồng bộ. Đồng thời sửa biểu tượng tiền
qua nguồn M84 gốc và ẩn cặp giá/coin thứ hai theo class Dark, thay vì tự hiển thị
thêm từ mô hình thanh toán local.

Kiểm tra website thật, không override UI cục bộ: build M871a, 33/33 file đúng
hash; HTML khớp sau khi loại đúng dòng Cloudflare Insights được CDN chèn. Browser
mở sáu thẻ vật liệu ở ba kích thước, năm thẻ Đề cử, ba thẻ Tank, ba thẻ Skin và
năm offer trong bộ lọc Xu Khóa. Ảnh tải đủ, biểu tượng tiền khớp payment có thể
dùng, cặp giá phụ ẩn; preview/cancel đạt, mọi bộ đếm apply/purchase bằng 0 và không
lỗi JavaScript. Chỉ thao tác xem trước/hủy, không xác nhận mua thật.

Để tránh tái diễn, đã sửa Handler của server: lỗi HTTP từ 400 trở lên dùng
`Cache-Control: no-store`, kể cả khi handler cố gắn cache công khai. Bốn phép thử
HTTP loopback dùng Handler thật kiểm tra GET/HEAD lỗi, header tường minh, cùng
200/206/304 thành công. Staging cũ đạt 35 bài cho frontend và 39 sau khi thêm bốn
bài cache; đây không phải bộ 248 bài local. Bản server được deploy khi không còn
kết nối game, có một lần restart có bảo vệ và backup:
`/srv/bb-html5/backups/before-http-cache-m871-release-20261229020912Z`.

Sau restart, health 200; cùng URL ảnh không tồn tại được gọi hai lần đều trả
404 + no-store + CF BYPASS, không có Age. Vá header không xóa các cache cũ; URL
ảnh có phiên bản M871a xử lý phần đó. Bằng chứng cuối đợt:
`E:/ToolLo/KiemTien/reports/bangbang-team/m871/shop-ui-public-a/` và các thư mục
release trong cùng run M871.

Hai dịch vụ RUNNING; hash server/app.py tại origin khớp bản đã review, không có
dòng ERROR/Traceback mới kể từ đợt phát hành server.

## Giới hạn còn mở

- Decoder S1049 đã có, nhưng server dự án hiện chưa phát gói này. Đợt này không
  tự thêm giao dịch nạp/mua VIP. Trong client Dark đã đối chiếu, nút mua VIP mang
  trạng thái chưa mở nạp VIP.
- Người mất kết nối lúc chốt trận hiện bị bộ lọc local coi là rời trận và không
  nhận thưởng. Phép thử ghi nhận hành vi hiện có, chưa xác nhận đó là chính sách
  grace/reconnect của Dark.
- Chưa xác minh xác suất từng sản phẩm giữa shop Dark và các hộp local, xác suất
  từng ô vòng quay, toàn bộ thưởng Lửa Trại, map130 hoặc AI Santa gốc.
- Menu Tiện ích M870 vẫn là UI tùy biến cần thay theo đường thao tác gốc. Pilot
  Shop không chứng minh các panel khác đã giống Dark hoặc toàn game hoàn tất.
- Hộp thoại ItemBuyAskFrame gốc đã tìm thấy nhưng chưa tích hợp. Các nhánh Shop
  ngoài cửa hàng thường còn dùng UI hiện có. Bản đồ component còn thiếu tại
  [DARK_UI_COMPONENT_MAP_M871.md](DARK_UI_COMPONENT_MAP_M871.md).
- Ba worker Claude đã chạy trên worktree riêng. Worker UI dừng do API trả 402
  hết hạn mức tổ chức; leader tiếp quản bằng agent Codex, không điều khiển chuột
  hoặc bàn phím của người dùng.
