# Handoff sau M881

Runtime `b1efcd6b30eadec9374ed8552a58ef0965919755` / `bb-dark-account-panels-m881-20261231` đã ở GitHub `master` và website.
Đọc [kết quả nghiệm thu](BB_DARK_PARITY_M881_RESULTS.md) và [bằng chứng](M881_RELEASE_EVIDENCE.json) trước khi sửa tiếp.

## Hợp đồng đã chốt

- UI dùng descriptor/art gốc; không tự vẽ ảnh thay thế. Nguồn mới phải có tên/hash và tình trạng kiểm chứng.
- Bản tin VIP dùng `nativeServerSeconds(this)` với controller có `.client`; không truyền client trực tiếp vào helper.
- `quests.initialize()` sở hữu dependency `netzone_meta.initialize()`; giữ idempotent initialization và transaction boundary.
- Claim9907999 gọi `netzone_meta.perform` trước transaction quest, giữ cùng operationId/biên nhận; không tách đường phát quà thứ hai.
- Hộp quà chỉ allowlist có consumer; lưu operationId thành công trước gửi; pending không được xóa khi kết quả mơ hồ.
- Test fixture browser phải cô lập snapshot giả khỏi bản tin native. Không sửa source render hoặc dữ liệu production để làm test xanh.

## Làm tiếp

1. Rà từng luồng người chơi của PvP/PvE tổ đội, Guild, shop và sự kiện đang có, chọn sai khác tái hiện được; sửa và nghiệm thu từng nhóm.
2. Các luật chưa có bằng chứng backend phải ghi cấu hình local. Ưu tiên lấy cấu hình/consumer server được chủ dự án cung cấp trước khi đổi luật/tiến độ thưởng.
3. Tìm ba icon nhỏ/SVIP6 lớn/PNG Kim Cương trong thư viện gốc; không coi SWF là PNG và không lấy ảnh gần giống.
4. Thanh toán VIP hiện chưa có hợp đồng xác minh: giữ nút gốc khóa đến khi có consumer/provider phù hợp.

## Triển khai an toàn

- Backup M881: `/srv/bb-html5/backups/before-team-m881-release-20261231024632Z`.
- Đã deploy xong; không chạy lại `release.py --deploy` của M881. Script so baseline cũ không dành cho bản phát hành sau.
- Bản sau lấy baseline từ runtime thực, chờ guard người chơi/checkpoint đạt, staging trước, kiểm hash origin/public và gzip sau.
- Tài khoản Dark/cookie/bằng chứng riêng để ngoài repo; không seed chúng vào tài khoản QA. Không dùng chuột/bàn phím desktop.
- Logs/ảnh M881 ở `E:/ToolLo/KiemTien/reports/bangbang-team/m881`; ảnh tổng hợp ở `C:\Users\Long Tong\Documents\Codex\2026-12-14\https-bangbang-goltong-io-vn-html5\reports\m881-deploy-review\REVIEW.html`.
