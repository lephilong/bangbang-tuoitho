# M846 — xoay, vòng lặp cha và hiệu ứng skin độc lập

Đã phát hành `bb-rotation-skins-20261217ai` lên website. Có sửa lỗi và nguồn mới được hỗ trợ; **chưa đánh dấu toàn bộ hiệu ứng hoặc mọi tổ hợp filter đã hoàn tất**.

## Lỗi đã sửa

**Bóng Groot xoay sai vị trí sau M845.** Source SwfBodyView.setBodyRotation đặt rotation của `body` và `shadow` riêng; nó giữ nguyên tọa độ shadow x10/y9. Trong atlas tách lớp M845, độ lệch này bị gộp vào ảnh rồi xoay lần nữa. Tái hiện bằng SWF nguồn: sai số tâm bóng khoảng 19,022 px ở 90°, 26,904 px ở 180°. Regression qua drawPart/drawFrame đi đỏ trước sửa.

Đưa độ lệch về placement của layer, trừ nó khỏi offset bitmap; không đổi pixel của sáu PNG Groot. Sau sửa, tám hướng trên Canvas/WebGL có sai số tâm bóng tối đa 0,004474 px trong phép so offline. [Trước sửa](evidence/M846_GROOT_SHADOW_BEFORE.json), [sau sửa và các mẫu filter](evidence/M846_GROOT_ROTATION_FILTER.json).

**Bốn skin giữ chết clip `effect` theo khung thân.** Đây là các movie con độc lập, không có script/mask/filter trong bốn cây nguồn này:

| Source thân | External ID | Khung thân | Chu kỳ effect | Ảnh khác nhau đo trong client |
|---|---:|---:|---:|---:|
| gangtiexia_pf06_body — Iron Man | 10126 | 1 | 12 | 12 |
| nangua_pf02_body — Bí Ngô Vương | 10605 | 1 | 24 | 24 |
| heibao_pf01_body — Black Panther | 10698 | 16 | 8 | 8 |
| niumo_body_pf02 — Ngưu Ma Vương | 10706 | 16 | 20 | 10, mỗi ảnh giữ nhiều frame theo nguồn |

Renderer cũ chỉ cho một ảnh khi giữ pose. Bốn regression qua đúng drawPart đi đỏ trước sửa, qua sau sửa. Bản mới tách shadow/base/effect; effect dùng stage tick, base theo khung thân. Giữ/freeze/chuyển pose không reset effect; tải lại component thì reset. Đồng hồ, thu hồi state và danh sách preload dùng chung cơ chế đã có; không đổi template, ID, kỹ năng, sát thương hay dữ liệu tài khoản.

## Bitmap và phép biến đổi gốc

Đã đọc 69 bitmap lossless và 69 shape hình chữ nhật từ bốn SWF có SHA ghim trong module. Xác minh shape chỉ dùng clipped bitmap fill, không line/curve/new-style/color-transform/mask chưa duyệt. Giữ bitmap, ma trận bitmap→shape→body và cờ nội suy 0x41/0x43 đến lượt draw cuối. Không raster sẵn phép biến đổi trước khi xoay. Alpha premultiplied của SWF được đổi sang PNG straight alpha; có thể có làm tròn một đơn vị màu trong quá trình chuyển biểu diễn.

Mười hai trang PNG, 940.434 byte, bộ nhớ giải mã 11.169.872 byte cho cả bốn source. Catalog giữ 102 tham chiếu frame, gồm frame lặp đúng nguồn. Hàm tái tạo bitmap chạy lại cho đúng SHA catalog `32beda7235587bca7ed304a973e6b497b32121236e9cbaea39b841d492153895`. [Bằng chứng trích bitmap](evidence/M846_BITMAP_EXTRACTION.json).

Catalog shadow mới nằm ở `m846_groot_rotation_catalog.json`. Giữ nguyên byte file `m845_nested_body_catalog.json` đã phát hành trước đó để tab cũ vẫn tải được đúng hash. Kiểm thử bảo vệ tương thích này có trong bộ test.

## Vòng lặp cha: điều gì đã kiểm tra

Dùng driver AS3 riêng trong QA, gắn vào display list nguyên gốc của năm source gồm Groot và bốn skin trên. Đọc trực tiếp currentFrame của các MovieClip con qua ExternalInterface; không suy ra pha từ timestamp HTML5. Source gốc của năm file không có script; chỉ driver quan sát được thêm vào wrapper QA. Wrapper không phát hành lên website.

Năm source, 25 thao tác gotoAndStop tới gần cuối/quay về 0/1/giữa timeline: các clip con giữ pha. gotoAndStop(0) trở về frame1; sau resume các clip con tiếp tục chạy. Các trình duyệt probe chỉ được phép request máy chủ localhost; không dùng tài khoản hoặc gọi máy chủ game. Đây là AVM2 trên **Ruffle offline**, không phải chứng nhận Adobe Flash hoặc kiểm thử nguyên game Flash. [Kết quả probe](evidence/M846_PARENT_LOOPS.json).

## Phạm vi rà source

228 tệp SWF có SHA khác nhau: 112 nguồn thân, 116 nguồn nòng trong catalog đã merge. Tất cả tải/đọc được và khớp hash; 8 nguồn có placement mask, 5 có placement filter, 117 có tag script. Việc kiểm tag **không chứng minh hiển thị đúng hoặc script đã được diễn giải đầy đủ**. [Danh sách và số liệu từng source](evidence/M846_SOURCE_AUDIT.json).

Tám nguồn thân có thêm sprite động ngoài body/shadow điều khiển. Groot đã được xử lý trong M845 và sửa placement ở đây; bốn nguồn ở bảng trên được bổ sung. Ba cây `leishen_pf03_body`, `sishen_pf01_body`, `shouwang_pf01_body` còn cần đối chiếu động/decompose thêm. Chưa gọi chúng là đã hoàn tất.

## Kết quả kiểm tra và những phần còn khác

- **209 JavaScript qua.** Có kiểm hash/kích thước bitmap, khung crop, nguồn/schema được phép, frame affine, cờ nội suy tới SpriteSurface thật, retry catalog sau hash sai, vòng đời/pose, và catalog cũ còn nguyên.
- Groot: 64 phép so tám hướng với shadow hoặc toàn thân, none/freeze/golden. Đạt ngưỡng đã công bố; sai số vùng đối tượng tối đa 6,764/255. Không phải khớp từng pixel.
- Bốn skin: **316 phép so duy nhất**, đủ các pha effect ở góc 0 và các mẫu xoay/filter; **284 đạt ngưỡng, 32 chưa đạt**. Ngưỡng giữ nguyên: sai số RGB trung bình vùng alpha >16 dưới 8/255, toàn ảnh dưới 2/255. Lớn nhất 14,261/255 trên vùng đối tượng. `passed=false` của các trường hợp chưa khớp được giữ lại trong [báo cáo từng phép so](evidence/M846_SKIN_PIXEL_AUDIT.json).
- Các trường hợp chưa đạt đều là freeze/golden tại các góc chéo: Iron Man và Black Panther 45°/225°; Ngưu Ma 45°/135°/225°/315°, trên cả hai backend. Chưa xác định đầy đủ sai lệch lấy mẫu/cache filter giữa HTML5, Ruffle và Adobe Flash. Không đổi shader filter chung chỉ để ép các mẫu này qua ngưỡng. Bộ kiểm tra liệt kê chính xác các trường hợp đã biết, sai lệch mới vẫn báo lỗi.
- Staging và domain đều khởi động tới đăng nhập, gỡ splash, prepareScene thật bằng dữ liệu mô phỏng cho bốn skin ở map7. Cả Canvas2D/WebGL đo được số ảnh trong bảng, thực thi được lượt filter xoay, 684 kiểm tra hash tài nguyên không có hash sai, không lỗi JavaScript. Đây không phải trận PvP xác thực hay trận trên Netzone.
- Chưa đối chiếu trọn vẹn lịch tick cha/callback khi render chậm hoặc khi nhiều packet đến giữa các frame; nhánh cha vẫn có logic bù thời gian hiện hữu. Probe ở trên chỉ xác minh thao tác goto/rewind và sự tồn tại/pha con tại các đường đã thử.
- Đường hóa đá/convolution vẫn chưa hoàn thiện; các tổ hợp xoay/filter khác, script của nguồn còn lại và toàn bộ hiệu ứng kỹ năng chưa được xác minh hết. Hai mép mask buff_fx frame2/frame3 từ M844 vẫn giữ trạng thái chưa khớp. Chưa có chứng cứ Adobe Flash trực tiếp cho các sai khác raster nêu trên.

## Tái chạy

```text
node tests/inventory_m846_sources.mjs
python tests/audit_m846_sources.py
python tests/extract_m846_bitmaps.py
python tests/audit_m846_rotation.py
python tests/audit_m846_skin_pixels.py
python tests/probe_m846_parent_loops.py --ffdec <ffdec.jar> --java <java>
```

Các script lấy đúng source công khai từ dự án khi cache thiếu, kiểm SHA và dùng browser headless riêng. Cần Playwright/Chrome, Pillow, NumPy; probe cần FFDec 26.4.0 và Java. Lệnh extract mặc định xuất vào `.work`, thêm `--write` mới thay file frontend. Skin pixel audit vẫn ghi 32 kết quả false đã nêu; không tăng ngưỡng để che chúng. Các công cụ và driver AS3 chỉ phục vụ QA.

Đã phát hành nóng 19 file frontend; không restart game. Backup `/srv/bb-html5/backups/before-rotation-skins-deploy-20261217T104303Z`. Origin/domain xác minh hash, gzip, import map, build và health; kiểm tra browser công khai qua. Không dùng tài khoản production của người dùng. Staging tạm đã dừng, production healthy. [Bằng chứng phát hành](evidence/M846_RELEASE.json).
