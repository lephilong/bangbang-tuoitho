# M870 — kết quả điều phối ba agent và kiểm tra tích hợp

Ngày 28/12/2026. Leader: Codex. Các worker chạy bằng Claude Code CLI trong worktree
riêng, không dùng chuột/bàn phím hoặc phiên trình duyệt của người dùng.

## Phân công và kết quả được nhận

| Worker | Model thực hiện | Kết quả được leader nghiệm thu |
|---|---|---|
| A — Combat | Qwen4-35B-A3B sau khi GLM quá tải | Bảy kiểm tra mới cho vòng đời PvE tổ đội và chủ phòng; sau đó hỗ trợ sửa thanh tác vụ vòng quay bằng ảnh trình duyệt thật |
| B — Guild/VIP | Qwen4-35B-A3B sau khi GLM quá tải | Bốn kiểm tra qua `guild_protocol.apply`: lời mời/chuyển đội, cooldown, quyền và giải thể; ghi lại điểm chưa xác minh của VIP |
| C — Shop/Events/UI | GLM-5.4 | Năm kiểm tra gọi mã render thật của `M8EventsUI` với cấu hình thưởng/công thức lấy từ module Python thật |

Hai giả thuyết ban đầu đã bị loại qua kiểm chứng: hoàn lượt PvE sau khi đã chơi
không có chứng cứ là luật gốc; lời mời đội Guild đã giải thể được FK cascade dọn đúng.
Phép thử phần thưởng đầu tiên của worker C chỉ so các hằng số tự khai báo đã bị
leader từ chối; bản được nhận gọi consumer thật và được kiểm chứng bằng mutation.

## Thay đổi có tác dụng trên website

- Ba nút Mua vé / Túi sự kiện / Thể lệ trước đây nằm ngang qua chân panel vòng quay,
  chồng thanh điều hướng ở 1280×800 và tràn khung ở các kích thước còn lại. Chuyển
  chúng vào menu **Tiện ích** trong phần tiêu đề Đổi Quà. Giữ nguyên handler, bốn
  dòng đổi trứng, phân trang và nút đóng.
- Menu có trạng thái mở/đóng cho công cụ trợ năng, điều hướng bàn phím, đóng bằng
  Escape hoặc bấm ra ngoài; listener được dọn khi đóng panel.
- Sửa tính nhất quán CSS: trang tải `m852_boot_styles.css`, nên sửa riêng CSS nguồn
  chưa đủ. Phép thử chạy builder thật trong thư mục tạm đã phát hiện bundle nền
  thiếu CSS fire-pip M868 và có 172 dòng M856 được vá trực tiếp vào bundle.
- Đưa nguyên phần vá M856 vào `m856_menu_overrides.css`, thêm vào manifest rồi tạo
  lại bundle. Giữ nội dung các bản vá cũ và đưa CSS nguồn hiện có vào bản thực tải.
- Đồng bộ meta build, phiên bản JS vòng quay và CSS bundle thành
  `bb-dark-team-m870-20261228`.

## Kiểm tra do leader chạy

- Python: **239 kiểm tra, đạt, bỏ qua 1**.
- JavaScript: **312 kiểm tra, đạt**.
- Trình duyệt headless: tái hiện lỗi trước bản sửa và kiểm tra bản tích hợp tại
  **1280×800, 1024×768, 800×600**. Kiểm tra menu, vị trí, bàn phím, bấm ngoài và đóng
  panel đạt; không lỗi JavaScript, không mua/quay/nhận quà trong phép thử.
- Bản sau dùng chính CSS bundle đã tạo lại. Harness ghim mốc lỗi `68e7695` để chạy
  lại được sau commit; có thể đổi bằng `BB_WHEEL_BASELINE_REF`.
- Staging: **35 kiểm tra của cây staging cũ đạt**, ứng dụng báo sẵn sàng. Con số này
  tách riêng bộ 239 kiểm tra hiện tại chạy ở local.

## Các phần còn mở

- VIP native và VIP phúc lợi hiện đọc hai nguồn dữ liệu; chưa có bằng chứng về
  cách Dark hợp nhất hai nguồn. Không tự ghép cấp, thời hạn hoặc phần thưởng.
- Luật gốc cho giới hạn lượt, reconnect grace và một số chi tiết chuyển đội chưa
  được xác minh; các kiểm tra mới bảo vệ hành vi local hiện tại.
- Xác suất vòng quay, Minion/Optimus Prime, số trang đổi trứng, chi tiết thưởng/
  nhãn Lửa Trại, hai nhãn PvE và Huấn luyện còn thiếu bằng chứng như spec đã ghi.
- Chưa nghiệm thu hình ảnh toàn bộ giao diện, toàn bộ trận rank/PvE với mô phỏng
  đầy đủ hoặc mọi hiệu ứng tank/skin. Đợt này không xác nhận game hoàn thiện 100%.

## Phát hành

Đã phát hành bốn file runtime, build `bb-dark-team-m870-20261228`, sau khi xác nhận
không còn kết nối người chơi. Backup:
`/srv/bb-html5/backups/before-team-m870-release-20261228160657Z`.

Hash cả bốn file tại origin khớp gói đã kiểm tra. Trên domain, JS và hai CSS khớp
byte; HTML khớp bản local sau khi loại đúng script Cloudflare Insights do CDN chèn.
`/health` trả 200, hai dịch vụ RUNNING, không có dòng lỗi mới trong log kể từ phát
hành. Kiểm tra headless sau triển khai mở được vòng quay ở cả ba kích thước,
không lỗi JavaScript. Phép đo ngoài phạm vi panel còn cần kiểm tra riêng phần
biên ảnh của nút Nạp tiền; đợt này không kết luận mọi panel đã hết lỗi hình ảnh.
