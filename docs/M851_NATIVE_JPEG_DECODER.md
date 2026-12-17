# M851 — màu bitmap từ bộ giải mã JPEG gốc

Đã phát hành `bb-native-jpeg-20261217an` lên https://bangbang.goltong.io.vn/html5/. Khôi phục màu của các bitmap JPEG3 bằng Adobe Flash thay cho bộ giải mã ảnh đang dùng lúc xuất atlas. Giữ alpha, kích thước, affine, pose, timeline và luật game. **Chưa đánh dấu toàn bộ tính năng/hiệu ứng đã hoàn tất.**

## Đối chiếu và bản sửa

Tách40 lớp/chiều của Edwina để tìm phần sai khác. Ở bitmap thân chính, alpha khớp từng byte nhưng RGB sau giải mã JPEG khác: vùng opaque có MAE4,296/255 giữa bộ giải mã cũ và Adobe. Thử chế độ JPEG nhanh không khắc phục. Đây là khác biệt ở pixel ảnh trước khi xoay hoặc áp filter, không phải bằng chứng cần sửa hệ số hóa đá.

Xuất4 payload DefineBitsJPEG3 nguyên byte từ3 source đã ghim hash: Thor bitmap21, Ichigo bitmap7, Edwina bitmap1/21. Wrapper tự tạo chỉ đặt bitmap vào hình chữ nhật tỷ lệ1, gốc nguyên pixel, không có parent transform/filter hay script nguồn. Probe Adobe32.0.0.465 được kiểm chữ ký/hash, MEDIUM, chạy trong desktop ẩn riêng. Không chuyển desktop hoặc nhập chuột/phím; không dùng phiên/tài khoản người dùng.

Kênh alpha của cả4 ảnh giải mã khớp từng byte với dữ liệu alpha zlib trong source. Pixel RGB được lấy qua BitmapData.draw/getPixels của Adobe ở phép vẽ tỷ lệ1. Giữ thông tin JPEG/payload/wrapper/capture/PNG SHA256 để truy nguồn. [Manifest nguồn và alpha](evidence/M851_NATIVE_BITMAPS.json), [native capture có kiểm chữ ký/script-free](evidence/M851_ADOBE_REPLAY.json).

Builder revisionM851 yêu cầu đủ capture cho JPEG: thiếu capture hoặc alpha không khớp thì dừng. Vẫn áp các color transform được authored trong source sau bước giải mã; ví dụ consumer bóng đen không được so trực tiếp với ảnh màu thô. Ba ảnh thân chưa có color transform được kiểm từng pixel trong trình duyệt: sai số RGBA tối đa0. [Fixture độc lập](../tests/fixtures/m851/native_jpegs.json), [kiểm tra cục bộ](evidence/M851_LOCAL_BROWSER.json).

Catalog mới `m851_native_body_catalog.json`, SHA `a70d15396af449001b455b9422e40ed237416e136cfbd2e759b964efef44f4ed`.16 trang ảnh,3 trang mới/13 tái sử dụng, tổng773.108 byte nén và5.689.436 byte giải mã. CatalogM850 giữ byte cũ. Rebuild292 subclip vẫn khớp hash nguồn,135 trạng thái bitmap trực tiếp; tái chạy bằng probe portable tạo cùng catalog. Rebuild revisionM850 cũng tạo lại đúng SHA cũ. [Rebuild](evidence/M851_SOURCE_REBUILD.json), [control M850](evidence/M851_HISTORICAL_M850.json).

## Kết quả hiện tại

Ngưỡng giữ nguyên: MAE RGB vùng alpha>16 dưới8/255, toàn ảnh dưới2/255. Bốn skin M846 được chạy lại316 phép so, đều đạt; ba cây thân chạy502 phép so,500 đạt. Tổng816/818. Hóa đá147/150 đạt. Không có kết quả đạt ở M850 chuyển thành false trong hai bộ.

| Bộ kiểm tra | M848 đạt | M850 đạt | M851 đạt |
|---|---:|---:|---:|
|80 phép so filter được theo dõi|53/80|80/80|80/80|
|Bộ rộng7 nguồn thân, hai backend|705/818|812/818|816/818|
|75 trạng thái hóa đá, hai backend|106/150|144/150|147/150|

So với M848,27 trường hợp filter được yêu cầu đã đạt; hóa đá xử lý thêm41 trong44 phép so từng false. Đây là số phép so, không phải số tank/tính năng riêng biệt. [Toàn bộ số đo](evidence/M851_PIXEL_AUDIT.json), [hóa đá](evidence/M851_STONE_PIXELS.json), [delta so M850](evidence/M851_DELTA.json).

## Phần còn lệch và chưa xác minh

- Edwina pose1/tick5/góc225°, chưa filter: Canvas/WebGL còn false, MAE vùng đối tượng8,0452/8,0458 trên255. Giữ nguyên ngưỡng8.
- Hóa đá Edwina góc225°: Canvas8,8399, WebGL9,0402; góc315°: WebGL8,0635. Ba kết quả vẫn false, không gọi là đã hoàn thành44/44.
- Còn cần xác minh cách raster/affine/lấy mẫu trong các tổ hợp đó. Control riêng có scale/skew/translation chưa đủ khớp để mở rộng đường hiệu chỉnh M849; các thử nghiệm đó không được đưa vào renderer phát hành.
- Chưa kiểm chứng mọi góc/zoom/DPR/mask/filter/pha của91 tank và325 skin; mép mask M844, parent catch-up khi khựng và các luật máy chủ/xác suất không có nguồn vẫn còn trong danh sách. Chưa đối chiếu được trận thực từng kỹ năng tại Netzone; không sử dụng phiên trình duyệt người dùng.

Đợt này sửa bitmap dùng bởi compositor HTML5 trong trận. Sảnh/gara có bộ phát SWF riêng; trạng thái tạm dừng hoạt ảnh theo Windows đã được làm rõ trong Cài đặt → Đồ họa ở M849. Không ghi thay đổi bitmap này thành đã sửa mọi animation sảnh/kho.

## Kiểm thử và phát hành

232 JavaScript tests qua; regression JPEG đã đỏ với catalog cũ. Hai kiểm tra Python cho builder qua: thiếu decoder phải dừng và alpha phải khớp từng byte. Không chạy lại bộ backend Python vì không thay backend.

Staging/public cùng build mới: xuất hiện màn hình đăng nhập, gỡ splash, prepareScene3 tank; convolution control,8 phép so bitmap M849,4 lượt đổi reduced-motion,128 control overlay,2 mẫu Thor và3 crop JPEG đều qua. Không lỗi JS hoặc sai hash. Đây là kiểm tra ẩn danh với fixture/tài nguyên thật đang phát hành; không phải xác minh đăng nhập tài khoản hoặc trận trên server tham khảo. [Staging](evidence/M851_STAGE_BROWSER.json), [public](evidence/M851_PUBLIC_BROWSER.json), [pixel JPEG public](evidence/M851_PUBLIC_JPEGS.json).

Phát hành nóng6 file frontend, không restart máy chủ; hash/gzip origin và domain khớp. Backup `/srv/bb-html5/backups/before-native-jpeg-deploy-20261217T145206Z`. Staging tạm đã dừng, production healthy. [Phát hành](evidence/M851_RELEASE.json).

## Tái chạy

```text
node --test tests/native_jpeg_decode.mjs tests/remaining_body_timelines.mjs
python tests/native_jpeg_builder.py
python tests/browser_native_jpeg.py --base-url https://bangbang.goltong.io.vn --output <report.json>
python tests/export_m851_native_jpegs.py --workspace <QA>
python tests/probe_m848_adobe.py --workspace <QA> --java <java> --medium --case-list <QA>/outputs/m851-native-jpegs/cases.json --output <QA>/outputs/m851-native-jpeg-replay
python tests/export_m851_native_jpegs.py --workspace <QA> --captures <QA>/outputs/m851-native-jpeg-replay
python tests/build_m848_native_groups.py --captures <QA>/outputs/m848-adobe-medium-filters --source-root <QA>/work/remaining-native-source --output <QA>/outputs/m851-native-groups --revision m851 --native-bitmaps <QA>/outputs/m851-native-jpegs
```

Audit body/stone ở M850 nhận `--catalog-file m851_native_body_catalog.json`; output/result chọn thư mục m851. Chúng vẫn trả exit1 vì2+3 kết quả false được giữ nguyên. Probe chỉ hỗ trợ Windows desktop ẩn riêng và đúng Adobe executable đã ghim; executable, seed và wrapper QA không phát hành lên website. Workspace/source/cache đầu vào giữ như M848.
