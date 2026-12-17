# M848 — filter gốc Adobe Flash và đầy đủ chuỗi hóa đá

Đã phát hành `bb-native-filters-20261217ak` lên https://bangbang.goltong.io.vn/html5/. Hóa đá hiện có convolution rồi chuyển xám, thay cho lớp xám đơn của M847. **Trong80 phép so được yêu cầu:53 đạt ngưỡng khi đối chiếu Adobe Flash,27 còn chưa khớp. Không đánh dấu tất cả đã hoàn tất.**

## Source và runtime dùng để kiểm chứng

Đã tải Flash Projector từ máy chủ Adobe, xác minh chữ ký Authenticode `Valid / Adobe Inc.` và ghim SHA256 `9d51df0c26e9ec4717a3da2e184cde831ca139d49e4a7c2f9e26028f8c4dfa52`. Runtime tự báo `WIN32,0,0,465`.

Chạy probe AS3 riêng trong một Windows desktop ẩn được tạo riêng cho mỗi đợt. Không gọi SwitchDesktop, không nhập chuột/phím, không đọc hoặc điều khiển desktop đang sử dụng. Chỉ trao đổi snapshot và kết quả với HTTP localhost. Snapshot đưa vào native runner được kiểm không có DoABC/SymbolClass/DoAction/clip scripts; driver quan sát là script riêng. Binary Adobe và SWF QA không phát hành lên website.

Source `TankMainFrame.onGameStateChanged` đặt `isHighQuality=false` ở trạng thái BATTLE; setter trong SystemSetModel chuyển thành `StageQuality.MEDIUM`. Vì vậy bảng kết quả cuối dùng **MEDIUM**, gán `.rotation` và `.filters` bằng API khi chạy. Các thử nghiệm HIGH trước đó chỉ là control; con số57/80 của HIGH không phải kết luận cuối cho trận.

[Hash source, phiên bản/chữ ký, thiết lập chất lượng và các hash snapshot/capture](evidence/M848_SOURCE_RUNTIME.json).

## Hóa đá: đã bổ sung convolution

GUITools.getStoneFilterList tạo ConvolutionFilter3×3 từ tám hệ số `[-2,-1,0 - 1,0,1,0,1,2]`, divisor5, bias100, rồi getGrayFilter. Probe Adobe xác nhận constructor **tự thêm số0 ở cuối**: `[-2,-1,-1,0,1,0,1,2,0]`. Control chín hệ số0/bias100 tạo màu100 đúng kỳ vọng. Ruffle đã bỏ qua control này ở M847, nên lúc đó chưa đủ bằng chứng để triển khai.

Bản mới giữ tám hệ số authored để truy nguồn, lưu riêng ma trận chín hệ số đã được runtime xác nhận. Giữ clamp=true, preserveAlpha=true, đúng thứ tự convolution→gray; gray lấy kênh đỏ làm RGB và giữ alpha.

- WebGL dùng chín mẫu texture trong pass filter, giữ alpha ở pixel giữa, clamp vào vùng ảnh thực thay vì phần FBO được cấp dư. Không có đọc ngược pixel GPU trong renderer.
- Canvas dùng nguồn RGBA bất biến cho mọi pixel lân cận; cache có phân biệt kernel/divisor/bias. Giữ một pixel ngoài viewport để convolution sát mép màn hình không mất lân cận.
- NativeStatusPresentation đưa đầy đủ chuỗi vào cả thân và nòng; khi callback remove đến thì bỏ filter theo luồng cũ. Kiểm tra callback không sửa actor/buff/movement dữ liệu gốc.
- Chẩn đoán hiện ghi `stone`, rendererReady=true; không còn gọi lớp xám đơn `stone-gray-only` là toàn bộ hiệu ứng.

Fixture5×5 dùng kết quả getPixel32 từ Adobe. Cả Canvas/WebGL có sai số pixel tối đa1,667/255 sau compositing; giữ lân cận sát mép có sai số0; đổi từ stone sang filter thường không giữ nhầm convolution. Sai số tối đa0,824/255 ở lượt reset. Có khác biệt làm tròn premultiplied; không gọi khớp từng byte.

Trên75 trạng thái RGBA nguồn Adobe, áp công thức convolution/gray rồi so với Adobe có sai số RGB trung bình vùng đối tượng lớn nhất0,599/255. Điều này kiểm chứng thuật toán; **không chứng minh mọi bitmap xoay của HTML5 đã được raster giống Flash**.

## Mask/vector/glow theo Flash gốc

Tái tạo292 snapshot subclip, đối chiếu hash với nguồn đã dùng cho native capture.135 trạng thái tiếp tục dùng bitmap/affine gốc; các nhóm cần raster lấy trực tiếp từ Adobe ở MEDIUM. Giữ21 track/clock và toàn bộ placement theo M847.

16 trang ảnh tổng752.672 byte nén,5.689.436 byte giải mã;12 trang giữ nguyên,4 trang mới. Catalog `m848_native_body_catalog.json`, SHA `431afae5d0d493a23ca9a2e0ce087fefd4a817de1faca584ea2fab7c75e9b0b1`. CatalogM847 và M846 cũ giữ nguyên byte để tab đang mở vẫn tải đúng dữ liệu.

[Bằng chứng tái tạo/hash292 nguồn](evidence/M848_NATIVE_GROUP_REBUILD.json). Native capture có309 wrapper trong thư mục QA, nhưng chỉ292 wrapper được builder chọn và xác minh;17 prototype dư không đi vào catalog hoặc website.

## Kết quả80 phép so và phần còn thiếu

Ngưỡng giữ như M846/M847: RGB MAE vùng alpha>16 dưới8/255, toàn ảnh dưới2/255. Không tăng ngưỡng để đổi kết quả false thành true.

| Nhóm được yêu cầu | Số phép so | Đạt với Adobe MEDIUM | Còn chưa khớp |
|---|---:|---:|---:|
|32 filter cũ của M846|32|16|16|
|48 phép so mới của M847|48|37|11|
|Tổng|80|53|27|

53 kết quả trên là **được xác minh lại bằng runtime gốc**, không có nghĩa đã sửa53 lỗi màu. Control identity của Adobe gần như giữ nguyên ảnh, trong khi Ruffle trước đó tự đổi ảnh ở góc chéo. Các hệ số freeze/golden giữ theo source.

27 kết quả còn lệch đã xác nhận bằng ảnh, không chỉ là “chưa thử”. Chưa chốt cách tái hiện chính xác lấy mẫu/raster của các tổ hợp xoay/filter đó. Có khác biệt ở hình chưa filter, nên chỉ chỉnh hệ số màu không giải quyết được. Đổi từ góc ghi trong tag SWF sang gán rotation lúc chạy không xóa sai lệch ở mẫu nhỏ.

Bộ rộng hơn gồm818 phép so hai backend trên7 nguồn thân:705 đạt,113 false; `passed=false`, từng số đo và danh sách27 nằm trong [báo cáo native](evidence/M848_NATIVE_PIXEL_AUDIT.json). Các false rộng hơn gồm cả những góc/ảnh chưa filter được thêm vào khi đổi từ Ruffle sang Adobe; không thu gọn chúng thành27 để gọi toàn bộ renderer đã chuẩn.

Hóa đá trên75 trạng thái/150 phép so hình cuối:106 đạt,44 false tại góc45°/135°/225°/315°. Không có false ở các mẫu ngang/dọc đã thử. Những sai khác hình cuối này vẫn được giữ trong [báo cáo hóa đá](evidence/M848_STONE_PIXELS.json), dù thuật toán convolution đã qua control độc lập. Chưa đối chiếu trận thực trên Netzone, mọi mức zoom/DPR, toàn bộ hiệu ứng kỹ năng hoặc mọi tổ hợp pha của mọi tank. Các giới hạn parent catch-up và mép mask M844 không được giải quyết trong bản này.

## Kiểm thử và phát hành

- **223 JavaScript tests qua**: native kernel/control/bias/clamp/alpha, callback body/cannon/remove, clock/pose, hash/crop/immutable catalogs và các regression cũ.
- Staging và website đều tới màn hình đăng nhập, gỡ splash; prepareScene ba tank Thor/Ichigo/Edwina bằng dữ liệu mô phỏng, hai backend, chạy đủ convolution và không lỗi JavaScript/hash. Pipeline5×5 Adobe và lượt reset/crop cũng qua trên cả hai backend thực tế đang phát hành.
- Không dùng tài khoản hoặc phiên trình duyệt của người dùng. Không thay backend hay luật sự kiện, không chạy lại bộ Python backend.

[Staging](evidence/M848_STAGE_BROWSER.json), [public](evidence/M848_PUBLIC_BROWSER.json). Phát hành nóng11 file frontend, không restart game. Backup `/srv/bb-html5/backups/before-native-filters-deploy-20261217T122818Z`. Hash/gzip trên origin/domain khớp, production healthy, staging đã dừng. [Phát hành](evidence/M848_RELEASE.json).

## Tái chạy

```text
node --test tests/stone_filter.mjs tests/remaining_body_timelines.mjs
python tests/probe_m848_adobe.py --workspace <QA-workspace> --java <java> --medium --runtime
python tests/probe_m848_adobe.py --workspace <QA-workspace> --java <java> --medium --groups
python tests/probe_m848_adobe.py --workspace <QA-workspace> --java <java> --medium --runtime --stone
python tests/build_m848_native_groups.py --captures <native-captures> --source-root <cache> --output <output>
python tests/audit_m848_body_native.py --workspace <QA-workspace> --full
python tests/audit_m848_stone.py --workspace <QA-workspace>
python tests/analyze_m848_adobe.py --workspace <QA-workspace>
```

Native runner chỉ hỗ trợ Windows và chỉ chấp nhận đúng Adobe binary có hash/chữ ký đã ghim. Nó không có fallback sang desktop đang mở. Workspace QA cần các snapshot/case JSON của auditM846/M847, FFDec26.4.0, Java và compiler seed từ M846 parent probe; source/capture được hash trước khi tái tạo. Builder mặc định ghi output riêng, thêm `--write` mới cập nhật frontend. Các audit pixel/analysis hiện trả lỗi vì vẫn còn kết quả false đã liệt kê; chúng khác với bộ unit/pipeline và không được công bố là toàn bộ đã qua.
