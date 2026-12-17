# M847 — đối chiếu filter, ba cây timeline và lớp xám hóa đá

Đã phát hành `bb-filter-timelines-20261217aj` lên https://bangbang.goltong.io.vn/html5/. Có sửa animation và bổ sung lớp chuyển xám hóa đá. **Chưa xác minh đầy đủ cache/filter với Adobe Flash; convolution hóa đá còn thiếu.**

## 32 trường hợp filter của M846

Đã tách hai phép đối chiếu để xác định nguyên nhân:

- Ảnh filter trực tiếp của Ruffle vẫn giữ **32/316 kết quả false** trong báo cáo M846. Không tăng ngưỡng hoặc đánh dấu lại thành true.
- Với SWF Iron Man nguyên gốc, thêm ColorMatrix đồng nhất cũng làm ảnh Ruffle thay đổi ở góc chéo. Sai số RGBA trung bình identity so với none khoảng 10,33 ở45° và11,01 ở225°; tại0°/90°/180°/270° bằng0. Có lệch ngay khi filter không thay đổi màu, nên phép so filter trực tiếp này chưa phải bằng chứng đáng tin để điều chỉnh công thức màu HTML5.
- Dùng ảnh RGBA nguồn **chưa filter**, áp đúng công thức ma trận màu gốc rồi so với HTML5: **128/128 phép so freeze/golden của bốn skin đạt**, sai số RGB vùng đối tượng lớn nhất0,562/255. Đây là kiểm tra công thức và dữ liệu hình gốc, không chứng nhận cacheAsBitmap của Adobe Flash.

[Đối chiếu công thức, identity và các kết quả false giữ nguyên](evidence/M847_FILTER_ORACLES.json). Các hệ số freeze/golden trong renderer giữ theo source. 32 trường hợp trực tiếp với Ruffle vẫn chưa xác minh được trên Adobe Flash/bản game tham khảo.

## Ba cây nguồn đã được hỗ trợ

Chỉ ba SHA source đã duyệt được dùng compositor mới. Tải/merge vào catalog và preload thông qua M6Assets; giữ ID tank, component, luật kỹ năng và template hiện có. Catalog mới có tên riêng; các catalog M845/M846 đã phát hành giữ nguyên byte cho tab đang mở.

| Source / tank | External ID | Nhánh con độc lập | Hành vi khi giữ khung thân |
|---|---:|---|---|
| leishen_pf03 — Thor |10193|16,15,15,50,50 khung|Trước1 ảnh; mới101 ảnh khác nhau trong101 lần lấy mẫu, hai backend|
| sishen_pf01 — Ichigo |10608|18 khung|Source thật lặp cùng một hình ở cả18 khung; giữ pose vẫn1 ảnh, không thêm chuyển động giả|
| shouwang_pf01 — Edwina Knight |10612|8,8,50,40,16,24,16,24 khung|Trước1 ảnh; mới101 ảnh khác nhau trong101 lần lấy mẫu, hai backend|

- Tách **21 track theo độ sâu**, giữ placement gốc theo từng pose. Pha con dùng stage clock hiện có; đổi pose/quay đầu không reset con, đổi component reset theo generation. Bóng nhiều khung vẫn theo parent; hai nhánh invert của Thor giữ đúng thứ tự.
- 292 snapshot subclip dùng cho chuyển đổi/đối chiếu. Trong đó135 trạng thái dùng bitmap lossless hoặc JPEG3+alpha gốc, ma trận affine, biến đổi màu và cờ lấy mẫu gốc. Shape chữ nhật chỉ được chấp nhận trong sai số một twip ở góc do lượng tử ma trận. Các nhánh mask/filter/vector còn lại được raster từ display list nguồn bằng Ruffle đã ghim phiên bản, không vẽ lại bằng hình thay thế.
- Mask bên trong clip57/28 và glow/blur40 khung của Edwina nằm trong từng subclip. Hai track invert dùng ảnh trắng theo alpha nguồn, phép đảo màu riêng trên Canvas/WebGL; trạng thái blend và chữ ký cache có phân biệt invert.
- 16 PNG,760.394 byte nén,5.708.360 byte giải mã. Tái chạy builder từ nguồn cho cùng SHA catalog `66e9b8130b51f7b2a38f30e180479911487292f41ea8ee6e19336f571cbeed81`.

[Track, chu kỳ, nguồn và dung lượng](evidence/M847_SOURCE_TREES.json). Probe AVM2 trên ba SWF nguyên gốc xác nhận **15 thao tác goto/rewind giữ pha con**, con chạy tiếp sau resume. Đây là Ruffle offline, không phải Adobe Flash. [Probe](evidence/M847_PARENT_LOOPS.json).

## Hóa đá

Export lại `asBasic.view.GUITools` trực tiếp từ TankLib.dat có hash lưu trong bằng chứng. Source thực sự tạo ConvolutionFilter3×3 bằng biểu thức tám hệ số `[-2,-1,0 - 1,0,1,0,1,2]`, divisor5, bias100, rồi `getGrayFilter()`.

Probe AVM2 cho thấy Ruffle trả lại mảng tám phần tử. Một control dùng ma trận hợp lệ chín số0, bias100 cũng bị bỏ qua; control ColorMatrix chuyển xám hoạt động. Vì vậy chưa xác định được cách Flash gốc xử lý hệ số thứ chín từ runtime này. Tài liệu [ConvolutionFilter](https://airsdk.dev/reference/actionscript/3.0/flash/filters/ConvolutionFilter.html) yêu cầu đủ matrixX×matrixY phần tử.

Đã phục hồi **pass xám cuối cùng đã xác nhận từ source** cho thân/nòng qua đường status filter hiện có. Ma trận lấy kênh đỏ làm cả ba kênh RGB, giữ alpha. Chẩn đoán ghi `stone-gray-only`, `complete:false`; `rendererReady:false` và lý do thiếu hệ số của toàn chuỗi convolution vẫn được giữ. Không coi lớp xám này là hiệu ứng hóa đá đầy đủ. [Source và control](evidence/M847_STONE_SOURCE.json).

## Kết quả kiểm tra và giới hạn

- **219 JavaScript tests qua**, gồm clock/pose/component, placement, thứ tự lớp, hash/crop, từ chối source lạ, sparse/dense preload, giữ hình lặp Ichigo và pass xám chưa đầy đủ. Backend không đổi, không chạy lại bộ Python backend.
- Ba cây:251 trạng thái,502 phép so hai backend. **406/406 phép so không filter đạt**. Tổng trực tiếp với Ruffle454 đạt,48 chưa đạt; giá trị false và từng trường hợp nằm trong [báo cáo](evidence/M847_COMPLEX_PIXELS.json). Với ảnh nguồn chưa filter và công thức màu gốc, **96/96 phép so filter đạt**, sai số vùng đối tượng lớn nhất3,457/255.
- Ngưỡng giữ như M846: RGB MAE vùng alpha>16 dưới8/255, toàn ảnh dưới2/255. Đạt ngưỡng không có nghĩa khớp từng pixel.
- Phủ50 stage tick đầu, các pose nguồn và tám hướng mẫu. Chưa phủ mọi tổ hợp pha theo bội chung của các chu kỳ, mọi mức zoom/DPR, hoặc toàn bộ kỹ năng trong trận thực trên Netzone. Lịch parent catch-up khi khựng/render chậm và hai mép mask buff_fx M844 vẫn chưa được giải quyết trong bản này.
- Staging và public đều khởi động tới đăng nhập, gỡ splash, prepareScene ba tank bằng dữ liệu mô phỏng, hiển thị hai backend, chạy lớp xám,505 kiểm hash tích lũy không sai, không lỗi JavaScript. [Staging](evidence/M847_STAGE_BROWSER.json), [public](evidence/M847_PUBLIC_BROWSER.json).
- Kiểm lại bốn skin M846 trên website: prepareScene và chuyển động/đường filter đều qua,684 kiểm hash tích lũy, không lỗi JavaScript. [Regression](evidence/M847_SKIN_REGRESSION_PUBLIC.json).

24 file frontend được phát hành nóng, không restart game. Backup `/srv/bb-html5/backups/before-filter-timelines-deploy-20261217T114142Z`. Origin/domain xác minh hash và gzip, production healthy; staging đã dừng. Chỉ dùng trình duyệt headless riêng, không dùng tài khoản production hoặc phiên trình duyệt của người dùng. [Phát hành](evidence/M847_RELEASE.json).

## Tái chạy

```text
node --test tests/remaining_body_timelines.mjs tests/stone_filter.mjs
python tests/build_m847_complex.py --source-root <cache> --output <output>
python tests/probe_m847_timelines.py --source-root <cache> --ffdec <ffdec.jar> --java <java>
python tests/audit_m847_complex.py --source-root <cache> --full
python tests/analyze_m847_filters.py --captures <pixel-output>
python tests/probe_m847_filter_identity.py --source-root <cache>
python tests/probe_m847_stone.py --source-root <cache> --seed <M846-probe-input.swf> --ffdec <ffdec.jar> --java <java>
```

Builder mặc định xuất vào `.work`, chỉ ghi frontend khi thêm `--write`. Cần Pillow,NumPy,Playwright/Chrome; probe cần FFDec26.4.0 và Java. M846 parent probe tạo `input.swf` dùng làm seed cho stone probe. Pixel audit trực tiếp và identity probe hiện **thoát lỗi đúng theo các sai khác Ruffle còn tồn tại**; analyzer công thức màu là phép kiểm riêng, không xóa hay đổi false của phép so trực tiếp. AS3 driver và SWF QA không được phát hành lên website.
