# M849 — lấy mẫu bitmap gốc và trạng thái giảm chuyển động

Đã phát hành `bb-bitmap-sampling-20261217al` lên https://bangbang.goltong.io.vn/html5/. Sửa lấy mẫu ảnh khi xoay cho bitmap gốc có fill0x41/0x43; thêm trạng thái hoạt ảnh theo hệ thống trong Cài đặt → Đồ họa. **Chưa đánh dấu toàn bộ game và mọi hiệu ứng đã hoàn tất.**

## Kết quả đối chiếu

Giữ nguyên ngưỡng M848: RGB MAE vùng alpha>16 dưới8/255, toàn ảnh dưới2/255. Dùng Adobe Flash32.0.0.465, MEDIUM và rotation/filter API theo source BATTLE; không thay bằng kết quả Ruffle.

| Bộ kiểm tra | M848 đạt | M849 đạt | Còn lệch |
|---|---:|---:|---:|
|80 phép so filter được theo dõi từ M846/M847|53/80|80/80|0|
|Bộ mở rộng7 nguồn thân, hai backend|705/818|798/818|20|
|75 trạng thái hóa đá, hai backend|106/150|144/150|6|

27 trường hợp filter đã xử lý nằm trong80 phép so cũ; không gọi93 phép so được cải thiện trong bộ rộng là93 lỗi người chơi riêng biệt. Không có kết quả đạt ở M848 chuyển thành false trong hai bộ đã đo. Bốn skin Iron Man/Bí Ngô/Black Panther/Ngưu Ma đạt316/316; MAE vùng đối tượng lớn nhất1,974/255.

[Toàn bộ818 số đo và80 trường hợp được theo dõi](evidence/M849_PIXEL_AUDIT.json), [150 phép so hóa đá](evidence/M849_STONE_PIXELS.json), [thay đổi so với M848](evidence/M849_DELTA.json).

## Nguyên nhân và bản sửa

Ảnh nguồn không xoay trùng Adobe gần như hoàn toàn. Sai lệch tăng ở góc chéo có cả trong ảnh chưa filter; thay hệ số màu hoặc tắt làm mượt cho tất cả bitmap đều không giải quyết đúng. Probe bitmap tự tạo độc lập xác định khác biệt pha lấy mẫu của Flash: chọn UV trong footprint pixel biến đổi, thay vì dịch vị trí tank.

BattleView truyền fill gốc vào SpriteSurface; renderer điều chỉnh source UV trước khi lưu lệnh cho filter. Giữ nguyên vị trí, quad, pose, affine, clock và ma trận màu nguồn. Cả Canvas và WebGL dùng cùng lệnh đã hiệu chỉnh; khi replay filter không áp lại lần hai. Fill0x43 vẫn dùng nearest, fill0x41 vẫn làm mượt.

Với ma trận tuyến tính nguồn→pixel backing có nghịch đảo `[A C; B D]`, độ lệch UV là `min(0,A,C)-(A+C)/2+0.5` và `min(0,B,D)-(B+D)/2+0.5`. Chỉ bật cho fill clipped0x41/0x43 có biến đổi cuối trực chuẩn, tỷ lệ1 và định thức dương. Có tính zoom, transform thành phần và DPR trước khi kiểm tra. Các trường hợp scale/skew/reflection chưa được xác nhận không áp dụng công thức; raster nhóm mask/vector không tự nhận cờ bitmap gốc. Không sửa catalog/atlas đã phát hành hoặc thêm ảnh theo từng góc chỉ để qua bài so.

Probe Adobe chạy trên desktop Windows ẩn riêng, không chuyển desktop, không điều khiển chuột/phím hoặc dùng phiên trình duyệt người dùng. Runtime giữ hash/chữ ký đã xác minh ở M848. Control gần nhất có24 góc ở mỗi trục; fixture hồi quy lưu64 điểm nguồn đo trực tiếp ở tám hướng, không loại điểm nào trong64 điểm đã chọn. [Fixture và hash các ảnh control](../tests/fixtures/m849/native_phase.json).

## Cài đặt chuyển động của hệ thống

Người dùng xác nhận bật Windows Animation effects thì thấy hoạt ảnh. Mã menu/portrait đang tôn trọng `prefers-reduced-motion`, nên khi hệ thống yêu cầu giảm chuyển động, ảnh tank ở sảnh/gara/kho được giữ tĩnh. Bản này hiển thị rõ trạng thái đó trong tab Đồ họa, kèm đường dẫn cài đặt Windows khi đang giảm chuyển động. Đổi cài đặt hệ thống cập nhật thông báo ngay; không xóa chỉnh sửa chưa lưu, không yêu cầu tải lại và có tháo listener khi đóng surface. Không thay đổi cài đặt Windows.

## Phần còn lệch hoặc chưa xác minh

- 20 phép so bộ rộng vẫn false: Thor ở tick26–32, góc0°, chưa filter, trên hai backend; Edwina ở tick5, góc135°/225°/315°, chưa filter, trên hai backend. Không gộp các kết quả này vào80 phép so filter đã đạt.
- 6 phép so hóa đá vẫn false: Edwina, pose1/tick5, góc135°/225°/315°, trên hai backend. MAE vùng đối tượng8,261–9,575/255, toàn ảnh0,322–0,405/255. Đây là sai lệch đã đo, không chỉ là chưa thử. So ảnh còn khác ở các lớp chi tiết/hiệu ứng; chưa có bản sửa tổng quát được xác minh cho các lớp đó.
- Chưa kiểm chứng toàn bộ góc liên tục, zoom/DPR và mọi tổ hợp mask/filter/pha của91 tank và325 skin. Hai mép mask M844 và lịch parent catch-up khi khựng vẫn nằm trong danh sách cần làm.
- Đối chiếu từng kỹ năng bằng trận thực ở Netzone vẫn bị chặn ở bước Cloudflare thủ công theo báo cáo trước; đợt này không vượt bước đó hoặc dùng phiên của người dùng. Luật máy chủ/xác suất sự kiện không có trong client gốc vẫn chưa thể gọi là tương đương hoàn toàn. Bản này không thay luật sự kiện hoặc backend.

## Kiểm thử và phát hành

228 JavaScript tests qua, gồm bốn regression mới tại đường BattleView→SpriteSurface/capture→replay và một kiểm tra hash fixture. Test đã đỏ trước bản sửa. Fixture hình thật kiểm tra drawPart và toàn chuỗi stone trên cả hai backend:8/8 phép so đạt. Kiểm tra thay đổi reduced-motion bốn lượt và dispose đều qua, giữ nguyên draft cài đặt. [Kiểm tra cục bộ](evidence/M849_LOCAL_BROWSER.json).

Staging và public cùng build mới: đăng nhập ẩn danh hiện đúng, splash được gỡ; prepareScene ba tank, convolution control và8 phép so bitmap gốc đều qua, không lỗi JavaScript. Không dùng tài khoản/phiên trình duyệt người dùng. [Staging](evidence/M849_STAGE_BROWSER.json), [public](evidence/M849_PUBLIC_BROWSER.json), [pipeline native và chuyển động public](evidence/M849_PUBLIC_NATIVE_PIPELINE.json).

Phát hành nóng4 file frontend, không restart máy chủ. Hash HTTP/gzip trên origin và domain đã khớp. Backup `/srv/bb-html5/backups/before-bitmap-sampling-deploy-20261217T133245Z`; staging tạm đã dừng, production healthy. Không chạy lại bộ backend Python vì không thay backend. [Bằng chứng phát hành](evidence/M849_RELEASE.json).

## Tái chạy

```text
node --test tests/native_bitmap_sampling.mjs tests/native_movie_resume.mjs tests/stone_filter.mjs
python tests/browser_native_bitmap_sampling.py --base-url https://bangbang.goltong.io.vn --output <report.json>
python tests/audit_m846_skin_pixels.py --source-root <QA>/work/remaining-native-source --output <QA>/outputs/m849-skin-pixels --native-captures <QA>/outputs/m848-adobe-medium-filters
python tests/audit_m848_body_native.py --workspace <QA> --full --output <QA>/outputs/m849-body-pixels
python tests/audit_m848_stone.py --workspace <QA> --output <QA>/outputs/m849-stone-pixels
python tests/analyze_m848_adobe.py --workspace <QA> --skin-output <QA>/outputs/m849-skin-pixels --body-output <QA>/outputs/m849-body-pixels --stone-output <QA>/outputs/m849-stone-pixels --result <QA>/outputs/m849-final-audit.json
```

Browser replay dùng fixture trong repository và tài nguyên công khai; không cần tài khoản. Bộ rộng cần workspace/capture gốc đã được hash ở M848. Body/analysis trả exit1 vì20 kết quả false được giữ nguyên; stone báo `passed=false` và liệt kê6 kết quả. Không coi các lệnh đó là bộ kiểm tra toàn phần đã xanh.
