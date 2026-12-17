# M850 — khôi phục overlay và màu hiệu ứng Thor

Đã phát hành `bb-native-overlay-20261217am` lên https://bangbang.goltong.io.vn/html5/. Sửa lỗi chuyển đổi hai lớp hiệu ứng của Thor: blend13 trong source là **overlay**, trước đây bị nhận thành invert và bị làm trắng RGB. Bản này khôi phục màu từ capture Adobe, giữ placement/timeline và thực hiện đúng phép trộn ở Canvas/WebGL.

## Chứng cứ gốc và chuyển đổi

Đọc display list bằng chính Adobe Flash32.0.0.465 MEDIUM trên snapshot source Thor có SHA `2f672e0bed4067a1899d2d459e40172dfdc0d15d54dae713139ca9ac752d6a3e`. Hai con ở đường dẫn1/4 và1/5 trả `blendMode="overlay"`, alpha1. Chúng tương ứng depth8/depth12, clip57, mỗi timeline50 khung. [Kết quả API trực tiếp](../tests/fixtures/m850/thor_blends.json).

Builder tái tạo và kiểm hash292 snapshot như M848, lấy lại RGB gốc cho hai track này. Catalog mới `m850_native_body_catalog.json`, SHA `6fe87c87fec26cba982e9ad21449bd763dae881afd47f2123524daef4e9f5cdb`. Giữ byte các catalogM847/M848 đã công bố.16 trang ảnh tổng781.438 byte nén và5.689.436 byte giải mã;15 trang tái sử dụng, chỉ1 trang mới. [Bằng chứng tái tạo](evidence/M850_SOURCE_REBUILD.json).

Revision mặc định của builder vẫn là M848; `--revision m850` mới chọn giữ màu và cách diễn giải overlay. Loader/guard hiện chọn đúng catalog mới. Đồng hồ con, pose cha, ma trận nguồn và thuật toán lấy mẫu M849 giữ theo đường cũ.

## Renderer

Canvas dùng composite overlay cho lệnh thông thường và lệnh trong capture filter. Cache phân biệt overlay với normal/add/invert.

WebGL tính overlay trên màu chưa premultiply, rồi kết hợp đúng alpha nguồn/đích. Chỉ sao chép vùng framebuffer có quad, mở rộng1 pixel; thực hiện copy GPU→GPU vào texture riêng. Framebuffer mặc định alpha=false dùng backing RGB; nhóm filter có alpha dùng backing RGBA. Hai backing được giữ riêng và tái sử dụng, tránh cấp lại chỉ vì đổi giữa nhóm có/không filter. Có reset sampler/blend, cấp lại sau context restore và giải phóng khi dispose. Renderer không gọi readPixels.

Control Adobe tự tạo gồm48 cấu hình: hai màu nguồn, bốn mức alpha nguồn, ba mức alpha đích, một/hai lớp overlay.128 phép so trên hai backend, gồm đường trực tiếp và nhóm filter, sai số kênh tối đa2,142/255 sau compositing; ngưỡng control4/255. Kiểm tra draw thường sau overlay, dùng lại backing khi chuyển RGB/RGBA, mất/khôi phục context và dispose đều qua. [Fixture gốc](../tests/fixtures/m850/overlay_control.json), [kiểm tra cục bộ](evidence/M850_LOCAL_BROWSER.json).

## Kết quả và phần còn thiếu

Ngưỡng bộ ảnh nguồn giữ nguyên: MAE RGB vùng alpha>16 dưới8/255, toàn ảnh dưới2/255. Không nới ngưỡng để đổi kết quả.

| Bộ kiểm tra | M848 đạt | M849 đạt | M850 đạt |
|---|---:|---:|---:|
|80 phép so filter được yêu cầu|53/80|80/80|80/80|
|Bộ rộng7 nguồn thân, hai backend|705/818|798/818|812/818|
|75 trạng thái hóa đá, hai backend|106/150|144/150|144/150|

14 phép so Thor trước đây còn false, tick26–32 ở góc0° chưa filter, nay đạt trên cả hai backend. Mẫu tick29 giảm MAE vùng đối tượng từ9,35 xuống3,75/255. Không có phép so đạt ở M849 chuyển thành false trong hai bộ đã đo. Bốn skin M846 vẫn đạt316/316.

Còn **6 phép so chưa filter và6 phép so hóa đá** của Edwina, pose1/tick5, góc135°/225°/315°, trên Canvas/WebGL. Đây là sai lệch đã đo. [818 số đo](evidence/M850_PIXEL_AUDIT.json), [150 số đo hóa đá](evidence/M850_STONE_PIXELS.json), [delta so M849](evidence/M850_DELTA.json).

Đã kiểm tra thêm thuộc tính cache của display list Edwina: các con được quan sát không bật cacheAsBitmap hoặc filter ở cấp đó. Thử áp pha UV chung lên raster nhóm không giải quyết được6 phép so còn lệch; thay đổi thử này không đi vào renderer phát hành. Cần đối chiếu tiếp các lớp raster/affine/timeline liên quan, giữ nguyên trạng thái chưa khớp. [Thuộc tính native](evidence/M850_EDWINA_DISPLAY_LIST.json).

Chưa xác minh mọi góc/zoom/DPR và mọi tổ hợp pha/mask/filter của91 tank,325 skin; mép mask M844 và parent catch-up khi khựng còn trong danh sách. Đối chiếu trận thực Netzone vẫn chưa qua bước Cloudflare thủ công; không dùng phiên trình duyệt người dùng. Các luật máy chủ/xác suất riêng không có trong source client vẫn chưa thể xác nhận đầy đủ. **Chưa đánh dấu toàn bộ tính năng game đã hoàn tất.** Bản này không thay backend hoặc luật sự kiện.

## Kiểm thử và phát hành

230 JavaScript tests qua; hai regression mới đã đỏ trước khi sửa. Staging/public cùng build mới: xuất hiện màn hình đăng nhập, gỡ splash, prepareScene ba tank; pipeline convolution,8 phép so bitmap M849,4 lượt thay reduced-motion,128 control overlay và2 phép so Thor đều qua. Không lỗi JavaScript, không dùng tài khoản hay phiên trình duyệt người dùng. Đây là QA hiển thị bằng fixture và tài nguyên đang phát hành, không phải trận thực ở bản tham khảo. [Staging](evidence/M850_STAGE_BROWSER.json), [public](evidence/M850_PUBLIC_BROWSER.json), [overlay public](evidence/M850_PUBLIC_OVERLAY.json).

Phát hành nóng7 file frontend, không restart máy chủ; hash/gzip origin và domain khớp. Backup `/srv/bb-html5/backups/before-native-overlay-deploy-20261217T140612Z`. Staging tạm đã dừng, production healthy. Không chạy lại bộ backend Python. [Phát hành](evidence/M850_RELEASE.json).

## Tái chạy

```text
node --test tests/native_overlay.mjs tests/remaining_body_timelines.mjs tests/native_bitmap_sampling.mjs
python tests/browser_native_overlay.py --base-url https://bangbang.goltong.io.vn --output <report.json>
python tests/build_m848_native_groups.py --captures <QA>/outputs/m848-adobe-medium-filters --source-root <QA>/work/remaining-native-source --output <QA>/outputs/m850-native-groups --revision m850
python tests/audit_m848_body_native.py --workspace <QA> --full --catalog-file m850_native_body_catalog.json --output <QA>/outputs/m850-body-pixels
python tests/audit_m848_stone.py --workspace <QA> --catalog-file m850_native_body_catalog.json --output <QA>/outputs/m850-stone-pixels
```

Tham số native-captures của audit bốn skin và tham số output/result của analysis ở M849 dùng lại được với thư mục m850. Các audit toàn bộ body/stone/analysis vẫn trả exit1 vì các kết quả Edwina false được giữ nguyên; không công bố bộ đó đã xanh hoàn toàn. Probe native dùng runtime/hash và desktop ẩn riêng của M848, không chuyển desktop hoặc nhập chuột/phím. Adobe executable và SWF probe không phát hành lên website.
