# M842 — animation tank ở sảnh, gara/kho skin và phòng chờ

Build `bb-menu-tank-motion-20261217ae`. Chỉ sửa frontend; không thay tài sản, kỹ năng, phần thưởng hoặc luật giao dịch.

## Lỗi được tái hiện và sửa

Phép thử gọi renderer thật với skin 10667, `size:100, preferNative:true` trả về **0** bộ phát native, dù bản ghi đánh dấu cần timeline gốc. Điều kiện cũ `size>=140` chặn cả yêu cầu explicit và các SWF có mask/lớp con. Đây là đường render dùng ở card phòng chờ thường 100px.

Sửa trong `M8UIAssets.createPortrait`: yêu cầu native rõ ràng hoặc `requiresNativeTimeline` được ưu tiên bất kể kích thước CSS. Các ảnh nhỏ thông thường tiếp tục dùng atlas. Card phòng thường/ngẫu nhiên yêu cầu native khi có dữ liệu; giữ cơ chế ưu tiên, tối đa 12 bộ phát, fallback, reduced-motion, disposal và cache player. Không thêm bobbing, particle hoặc chuyển động tự tạo lên ảnh nguồn tĩnh. Hai regression đi đỏ trước sửa, qua sau sửa.

## Kiểm tra toàn bộ registry hiển thị

Trình duyệt headless riêng, không đăng nhập production: render lần lượt **413 external ID**, mỗi nhóm tối đa 4 ảnh, so sánh ảnh chụp thật trong nhiều thời điểm. Tắt halo trong phép thử để không nhầm vòng sáng chuyển động với thân tank bị đứng. Cả 413 đều có nội dung ảnh; không lỗi JavaScript.

- 145 ngoại hình có thay đổi pixel thực tế.
- 268 ngoại hình không có chuyển động thân trong nguồn đang dùng: 263 PNG, 4 WebP một frame được kiểm tra bytes/SHA và số frame, 1 SWF một frame.
- External 673 ban đầu bị phép thử báo sai vì metadata gọi nó là animation. Kiểm tra SWF `yadianna03.swf` cho thấy 1 frame, không có DefineSprite; tag `[69,36,32,26,1,0]`. Wrapper SHA `07aedb4c83293e96c79a36c74dcb34d4ae3c73405ad9e698db841b17de6d5232`; source SHA `daf7995a417c0e1ec02f9e301610234536ca484190b243639f5ff69ee84d04fd`. Giữ báo cáo thô và ghi riêng chứng cứ ảnh nguồn tĩnh; không sửa phép thử để bỏ qua một renderer đứng chưa giải thích được.
- Registry menus có 91 tank, 344 mục skin/biến thể; không mục nào thiếu portrait. Con số mục registry không đồng nghĩa 344 skin vật phẩm độc lập.

Báo cáo từng ID: `M842_MENU_MOTION_AUDIT.json`. Đây là bằng chứng render ở kích thước xem lớn; không phải bằng chứng đã đối chiếu từng kỹ năng trong trận với Netzone. Tài nguyên animation không thay đổi trong bản phát hành này.

## Kiểm tra staging

- Cả **16** ngoại hình có `requiresNativeTimeline` trong registry đã được render ở **100px**, chụp nhiều thời điểm và xác nhận chuyển động, không lỗi JS. SWF được phát thực tế, không chỉ kiểm tra URL tồn tại.
- Tài khoản QA riêng: Barbatos ở gara chuyển động ngay sau mở, sau suspend/visibility, sau controller refresh, sau ba lần mở/đóng kho skin, sau đổi tank xuất chiến về sảnh và trong phòng PvP thật. Mỗi đoạn có 4–6 ảnh pixel khác nhau. Player trong phòng được giữ qua cập nhật trạng thái.
- Bốn kích thước cửa sổ 1440×1000, 1000×600, 844×390, 390×844. 182 kiểm thử JavaScript qua. Backend không đổi.

## Phạm vi còn chưa hoàn tất của toàn dự án

Các kiểm tra trên xác minh animation/menu đã nêu, không xác nhận toàn bộ tính năng và luật máy chủ đã giống Bang Bang gốc. Xác suất/quỹ/bảo đảm vòng quay dùng vé 3205528, pool/lịch xoay MysteriousStore và đối chiếu trực tiếp mọi kỹ năng vẫn thiếu nguồn máy chủ phù hợp hoặc bị chặn ở bước xác minh thủ công của bản tham khảo; xem M840/M841 và COMPLETION_WORKLOG. Không đánh dấu toàn dự án hoàn tất, không tự tạo các luật chưa có chứng cứ.

Đã phát hành 4 file frontend với preimage/hash/gzip guard, không restart server. Domain xác minh hash cả 4 file, build và health; đăng nhập ẩn danh không lỗi. Kiểm tra tiếp 16 native-required ở 100px ngay trên domain công khai: tất cả có pixel chuyển động, không lỗi JS. Không dùng tài khoản production của người dùng.
