# M844 — buff có filter và timeline lồng

Build `bb-skill-mask-20261217ag`. Phạm vi đợt này là bộ phát hiệu ứng theo source đã có; không xác nhận toàn bộ game đã giống bản tham khảo.

## Lỗi đã sửa

`BattleView.drawBuffs` chỉ dùng đồng hồ sân khấu cho vòng sáng được gắn `nativeConsumer`. Buff thường, kể cả SWF có glow và clip con, còn lấy chỉ số frame theo thời gian thực. Tái hiện qua đúng drawBuffs, catalog và NativeEffectClock: các mốc `[0,500,500,30000]` làm Groot phá giáp và hai buff cầu Tư Mã Ý nhảy từ chỉ số 0 lên 12 sau một lần khựng 500 ms. Kakashi nhảy lên 5. Sau sửa cả năm mẫu đều là `[0,1,1,2]`.

Chạy `node --test tests/skill_buff_stage_clock.mjs` trước sửa: 5 lỗi, 1 qua; sau sửa cùng các ca bảo vệ nguồn: 8 qua. Kiểm tra lifecycle buff hiện có cũng qua, loại trừ việc gói buff tạo lại movie ngoài ý muốn là nguyên nhân của lỗi này.

## Căn cứ nguồn và giới hạn áp dụng

- `CTank.addBuffSwf`, `AINpcObject` và `NpcObject` tạo `AutoCenterLoader`. Lớp này tải movie tự chạy, chỉ tự căn giữa khi contentLoaderInfo.width > 1; không dùng quy tắc hoàn tất end-exclusive của CMovieClipLite.
- Sân khấu TankLoader hiện có là 24 Hz. Đây là nhịp danh nghĩa từ source, chưa phải FPS đo tại máy chủ tham khảo. Buff dùng chung tick trình bày đã có, mỗi lần render mới tiến tối đa một tick; hai lượt vẽ cùng timestamp không tiến trùng.
- Đã kiểm tra 23 đường dẫn buff root không script, tương ứng 21 SHA-256 khác nhau. Chỉ source có SHA khớp, đúng mode và đủ frame gốc mới dùng nhánh mới. Có 534 dòng buff canonical tham chiếu các SWF đã duyệt, vì nhiều tank dùng chung tài nguyên; số này không có nghĩa 534 kỹ năng đã được chơi thử.
- Hai SWF `buff_simae` và `buff_sima_pfe` có root 10 frame, một child `cannon` 16 frame, đặt identity. Source root chỉ đặt child ở frame1 và có `gotoAndPlay(1)` ở frame2/frame10. Giữ chu kỳ child 16 frame độc lập; không đổi thành chu kỳ root 10 frame. Hai SHA được ghim, kiểm tra cả placement, root transforms và tương ứng frame atlas. Không chạy ActionScript mới trong gameplay.
- Root movies của buff này bao gồm frame cuối rồi quay vòng. Buff một frame giữ nguyên; tham chiếu buff chồng nhau, refresh timer và REMOVE+ADD tiếp tục theo `nativeBuffVisualStart`.
- Các SWF chưa duyệt tiếp tục dùng nhánh có sẵn. Không thay atlas, không thêm ánh sáng/hạt tự tạo, không đổi sát thương, cooldown hoặc luật server.

## Mask/filter và phép so ảnh

Trong 52 source của đợt khảo sát trước, tìm được mask/filter/blend trong bốn file: phá giáp Groot, `sceneItem/buff_fx`, body Groot và cannon Groot. Số lượng là placement tags, không phải số bộ lọc duy nhất. Danh sách, SHA và số lượng nằm ở [source evidence](evidence/M844_SOURCE_FEATURES.json).

Đã chụp 95 khung từ năm SWF: phá giáp Groot 15, vệt sáng buff_fx 36, vụ nổ Groot 12 và hai child cầu Tư Mã Ý 16+16. Harness tạo snapshot display list, giữ nguyên shapes/bitmaps, mask, filter, color transform; so bộ phát Ruffle offline đã ghim với atlas hiện tại. Child tĩnh được giữ đúng trạng thái; riêng hai source root có script đã duyệt thì snapshot QA bỏ script root và cố định trạng thái child. Wrapper chỉ dùng để kiểm tra, không phát hành lên website.

93/95 khung đạt ngưỡng chặt: vùng alpha >16 giao nhau ít nhất 85%, chênh tổng alpha <=20%, sai số màu premultiplied trung bình <=4/255. Hai khung **buff_fx frame2 và frame3 chưa khớp ngưỡng**: cạnh mask lúc vừa xuất hiện rất nhỏ, mẫu native/atlas có lần lượt 36/24 và 204/164 pixel alpha >16. Đã xem phóng to: hình và vị trí tương ứng, mép raster khác. Chưa có Adobe Flash/bản tham khảo để kết luận bên nào đúng; giữ atlas gốc, không coi hai khung này là đã khớp hoàn toàn. [Kết quả từng khung](evidence/M844_MASK_PIXEL_AUDIT.json) giữ `passed=false` cho chúng, không che sai lệch bằng cách nới ngưỡng.

Tái chạy độc lập, cần Playwright + Chrome, Pillow, NumPy:

```text
python tests/audit_skill_mask_pixels.py
python tests/verify_skill_mask_pixels.py
```

Script tải công khai đúng năm source từ website của dự án nếu cache thiếu, kiểm SHA trước khi dựng snapshot. Không đăng nhập hay dùng trình duyệt đang mở của người dùng. Lệnh thứ hai chỉ chấp nhận hai khác biệt đã ghi tên; sai lệch mới sẽ báo lỗi.

## Kiểm tra và phần chưa xác minh

- 192 kiểm tra JavaScript qua. Backend không đổi.
- Trình duyệt Chrome headless riêng trên staging: trang khởi động tới đăng nhập, splash được gỡ; pipeline drawBuffs/drawSequence thật cùng atlas thật phát đủ chu kỳ năm buff, có nhiều ảnh khác nhau, không lỗi JavaScript. Đây là phát lại với timestamp mô phỏng; không phải năm kỹ năng được server/reference cast trong trận thực.
- Chưa đối chiếu đầy đủ mọi frame của body/cannon Groot có nhiều clip con, mọi tổ hợp mask/filter/color transform/blend của tất cả skin, hoặc tương tác frame script phức tạp ngoài hai root đã duyệt.
- Ruffle offline là bộ phát đối chiếu bổ sung, không phải chứng nhận khớp Adobe Flash. Không dùng số lượng catalog ready hoặc test qua làm chứng cứ toàn bộ tank đã giống Netzone.

Đã phát hành nóng ba file frontend, không restart dịch vụ. Backup: `/srv/bb-html5/backups/before-skill-mask-deploy-20261217T084835Z`. Origin và domain xác minh build/import map, SHA-256 cả ba file, gzip và health. Trên domain, Chrome headless ẩn danh đã vào màn hình đăng nhập và phát lại đủ chu kỳ năm buff qua pipeline thật, `[0,1,1,2]`, có nhiều khung ảnh khác nhau, không lỗi JavaScript. Không dùng tài khoản hoặc phiên trình duyệt production của người dùng. Staging tạm đã dừng, production vẫn healthy. [Bằng chứng phát hành](evidence/M844_RELEASE.json).
