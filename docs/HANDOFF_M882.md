# Handoff M882

Runtime `fb474218030a1ab99ed84cd38bd9b1a068d687f1` / `bb-dark-team-finder-m882-20261231` đã ở GitHub và website.
Đọc [kết quả](BB_DARK_PARITY_M882_RESULTS.md), [source contract](M882_PVE_FINDER_SOURCE.md)
và [evidence](M882_RELEASE_EVIDENCE.json) trước khi sửa tiếp.

## Không phá hợp đồng

- rooms-v1 directory là API local authenticated, không phải native type4.
  Không leak access/roster/private state, không bỏ join revalidation/expected kind.
- Personal status lấy profile từ session cookie, không nhận accountId để đọc
  người khác. AWARDS/DAILY_LIMIT/reserve/settle và outbox cũ vẫn là authority.
- Finder poll không set play.busy; luôn dọn request/modal/password/timer;
  callback giữ account/generation/phase. API fail phải bỏ data/disable CTA.
- Native frames/art không tự vẽ;26 binding PNG Flash khác revision phải giữ
  sourceVariant, không đổi thành verified Dark bằng lời mô tả.
- Stage size pve finder là1018×618, còn bản đồ chương1000×600. Dock dùng panel
  size, không so layout.width với1018 vì world có thể rộng hơn panel.
- Không thêm lại caption HTML lên Guild bitmap đã có chữ; không chạy RAF của
  marker chương nằm ngoài DOM khi finder mở.

## Phần nên rà tiếp

1. Phòng chờ co-op hiện vẫn dùng hợp đồng/UI shared room type3; xem xét ghép
   presentation phòng PvE gốc với roster2người khi có đủ callsite, giữ guard
   host/ready/invite/password và không cast packet type.
2. Rà Guild member-management/skills, shop offer/quota và từng route sự kiện
   có consumer thật. Các luật Dark ẩn cần cấu hình/source server, không đoán từ UI.
3. Tìm source bitmap đúng revision cho26 binding và các icon/SVIP6/Kim Cương
   còn thiếu; không giải mã/bẻ bảo vệ package và không lấy ảnh tự vẽ thay.
4. Đo performance production tách cold asset/CPU/GPU/native RTT khi có phép đo
   tái hiện; kết quả scene qua SSH staging không đại diện ping người chơi.

## Triển khai

- Backup M882: `/srv/bb-html5/backups/before-team-m882-release-20261231040458Z`. Runtime đã deploy; không chạy lại M882 --deploy.
- Bản sau chọn baseline thực hiện hành, staging/guard0player/checkpoint trước
  restart, kiểm origin/public +URL/version/gzip sau.
- Evidence/ảnh ở `E:/ToolLo/KiemTien/reports/bangbang-team/m882` và
  `C:\Users\Long Tong\Documents\Codex\2026-12-14\https-bangbang-goltong-io-vn-html5\reports\m882-deploy-review\REVIEW.html`. Source riêng tư/tài khoản Dark giữ ngoài repo.
