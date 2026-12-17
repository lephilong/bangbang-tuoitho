# M845 — mask/filter và clip con độc lập của thân Groot

Build `bb-complex-mask-20261217ah`. Đã phát hành lên website. Đợt này sửa một lỗi có thể tái hiện từ source, không đánh dấu toàn bộ hiệu ứng/tank đã khớp bản tham khảo.

## Sai lệch và căn cứ nguồn

Source `zh_CN/tank/body/shuren_pf01_body.swf`, SHA-256 `568dae39787bf5fb72d14febe7c82c4dcf14890d88eb8cb428b0b7b4affac1a4`, có root một khung và sprite thân 36 dài 100 khung. Các sprite con 11/12/13 dài 20 khung, sprite 14 dài 40 khung, sprite 29 dài 25 khung; chúng được đặt từ đầu, không bị xóa/thay trong timeline thân. Có tám placement mask, năm placement filter và bốn placement blend add. Source này không có script.

`SwfBodyStateProxy` trong TankLib điều khiển `m_mcBody`/`m_mcShadow` bằng gotoAndStop; FREEZE chỉ stop hai movie này. Nó không stop đệ quy các clip con. Body không label chạy idle mỗi hai normal tick, move mỗi tick, rush bước hai; trước totalFrames thì quay về frame1. Các quy tắc này được giữ nguyên.

Phép thử giữ thân ở frame1: source SWF vẫn có lá và viền sáng chuyển động; atlas cũ của HTML5 không thay ảnh. Lệnh tái hiện trước sửa `python work/audit_complex_body.py` trong workspace nhiệm vụ báo `nativeHeldParentChildrenMove=true`, `atlasHeldParentChildrenMove=false` rồi đi đỏ. Hai regression qua đúng `BattleView.drawPart` cũng đi đỏ trước khi nối bộ phát mới: các layer đều bị ép về cùng chỉ số của thân.

Nguyên nhân: atlas thân gộp các clip con đang chạy vào chuỗi ảnh được điều khiển theo khung của thân. Khi thân giữ một frame, các clip con bị giữ theo. Việc giải mã ảnh chưa xong đã được loại trừ: harness chờ decode toàn bộ ảnh và vẽ đủ lớp trước khi so.

## Sửa theo display list gốc

Tách đúng sáu nhóm theo thứ tự depth, giữ mask trong nhóm chứa nội dung bị mask:

| Nhóm | Vùng nguồn | Đồng hồ |
|---|---|---|
| Shadow | root depth1 | Tĩnh |
| Base | body depth1 | Tĩnh |
| Leaves | body depth2, sprite14 và các con 20 khung | Stage, chu kỳ 40 |
| Masked add | body depth32–47, bốn mask và highlight blend8 | Khung thân, hòa add |
| Glow | body depth48, sprite29 cùng các glow filter con | Stage, chu kỳ 25 |
| Masked top | body depth50–72, các mask còn lại | Khung thân |

267 khung nhóm được raster trực tiếp từ source bằng Ruffle offline đã ghim; pack thành sáu PNG có hash nội dung, tổng 166.522 byte, bộ nhớ giải mã 1.945.400 byte. Không chạy thêm player SWF trong trận. Các bộ lọc/mask/color transform được giữ trong ảnh nhóm; draw add dùng chế độ hòa đã có của SpriteSurface. Khung điều khiển cuối của body vẫn theo quy tắc end-exclusive gốc; xuất đủ 100 khung nhóm không có nghĩa tự cho phép render khung 100.

Chỉ descriptor có đúng SHA nguồn, schema, sáu nhóm và độ dài đã duyệt mới dùng nhánh này. Hai external ID trong catalog đã merge hiện tham chiếu đúng source là **833 và 10611**. Không áp dụng hiệu ứng của source này sang tank/skin khác.

Clip con dùng chung stage tick để tránh tăng hai lần khi cùng frame được vẽ nhiều lượt. Chuyển pose hoặc giữ/freeze thân không reset chu kỳ con; tải lại component mới reset. Actor tạm bị ẩn/fog giữ đồng hồ, còn chết/xóa/đổi đời hoặc thay ngoại hình thì thu hồi state. Cập nhật đồng thời binding ảnh và danh sách trang preload/decoded bytes; không đổi ID component, bảng kỹ năng, sát thương, cooldown hay luật server.

## Đối chiếu và kiểm thử

- So bảy trạng thái với cả display list nguyên khối và sáu nhóm tách: IoU vùng alpha đáng kể là 1, sai số màu premultiplied trung bình khoảng 0,024/255. [Bằng chứng ghép nhóm](evidence/M845_DEPTH_GROUP_COMPARISON.json).
- Mười trạng thái thân, gồm các pose 1/40/99, nhiều pha clip con và alpha 50%; thêm 66 trạng thái nòng (đủ 50 khung idle, 16 tổ hợp recoil/child).
- Nòng `shuren_pf01_cannon.swf` có SHA `ae71388c01886563829c04e4a317dd9650ce585a3e24feb9861d285063efbab1`, child50 và root7. Đã trích MainTimeline: frame2/frame7 chỉ gotoAndPlay(1). Snapshot QA giữ root1 hoặc root3–6 và từng pha child; không thực thi script mới trong gameplay. Atlas nòng không bị thay trong đợt này.
- Tổng 152 phép so qua pipeline drawPart/drawFrame thật trên **Canvas2D và WebGL thật được khởi tạo trong Chrome headless**. Ngưỡng công khai: sai số trung bình toàn ảnh <1/255 và vùng đối tượng <4/255; lớn nhất lần lượt vùng thân 0,531/255, vùng nòng 3,748/255. Có sai số raster cục bộ lớn hơn, không gọi đây là khớp từng pixel hay chứng nhận Adobe Flash. [Kết quả từng phép so](evidence/M845_PIXEL_AUDIT.json).
- Bảy kiểm thử mới: đồng hồ clip con/pose/freeze, không tăng hai lần, chu kỳ 40/25, reload, fog/lifecycle, hash/kích thước mọi trang PNG, merge preload và giữ template, khóa source/schema, retry sau catalog sai hash. Toàn bộ **199 JavaScript qua**; backend không đổi.
- Staging và domain: khởi động tới đăng nhập, gỡ splash; tải catalog đầy đủ và prepareScene thật cho Groot833 ở map7. 163 kiểm tra hash tài nguyên, không hash sai. Khi giữ thân, renderer cũ có một ảnh, renderer mới có 34 ảnh khác nhau trong 41 tick, cả hai backend đều qua và không lỗi JavaScript. Đây là scene dữ liệu/timestamp mô phỏng, không phải trận PvP xác thực hoặc trận ở Netzone.

Các công cụ tái chạy không dùng trình duyệt/tài khoản người dùng:

```text
python tests/audit_complex_body.py --after --cannon
python tests/verify_complex_body_pixels.py
node --test tests/complex_body_catalog.mjs tests/complex_body_layers.mjs
```

Cần Playwright + Chrome, Pillow, NumPy. Script lấy công khai đúng hai SWF nguồn của dự án khi cache thiếu và kiểm SHA trước khi dùng. Wrapper snapshot chỉ là QA, không được phát hành. `tests/build_complex_body_atlas.py` lưu quy trình raster/pack nguồn; chạy lại trên môi trường GPU khác có thể cho sai số raster/hash khác và cần duyệt lại trước khi đổi pin catalog.

## Chưa xác minh đầy đủ

- Chưa có phép so trực tiếp với Adobe Flash hoặc trận ở máy chủ tham khảo. Bộ phát đối chiếu là Ruffle offline, không được xem là bản gốc chạy thực tế.
- Chưa thử hết tích các pose thân × pha con × rotation × status filter. Đã kiểm tra giữ/freeze pose và reset component; việc frame-script/rewind trong mọi tình huống cha quay vòng chưa có chứng cứ chạy native đầy đủ, không đánh dấu đã xong.
- Chưa duyệt mọi cây mask/filter/blend và frame script của tất cả tank/skin. Nhánh mới chỉ cho đúng source nêu trên.
- Hai mép mask `buff_fx` frame2/frame3 còn khác trong M844 không được sửa/đánh dấu đã khớp bởi đợt này. Luật máy chủ riêng và các mục thiếu chứng cứ trước đó vẫn giữ trạng thái chưa xác minh.

Đã phát hành nóng 11 file frontend, không restart game. Backup `/srv/bb-html5/backups/before-complex-mask-deploy-20261217T092034Z`. Origin/domain kiểm build, import map, gzip, SHA cả 11 file và health; kiểm tra trình duyệt công khai qua. Không dùng tài khoản production của người dùng. Staging tạm đã dừng, production healthy. [Bằng chứng phát hành](evidence/M845_RELEASE.json).
