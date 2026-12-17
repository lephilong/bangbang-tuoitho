# M837 — Phần thưởng PvE/Boss và hạn mức Guild

Bản phát hành `bb-netzone-progress-20261216z`.

- Quà vĩnh viễn từ PvE/Boss không cộng vào chồng vật phẩm đang có thời hạn. Tách riêng vào chồng vĩnh viễn; nếu không đủ chỗ, cơ chế thưởng chờ giữ nguyên toàn bộ quà.
- Bộ đếm đóng góp và ngày gia nhập Guild dùng UTC+7, đồng bộ với điểm danh/sự kiện. Không phụ thuộc timezone hệ điều hành; giữ nguyên học kỹ năng, đội và lịch sử gia nhập khi chuyển ngày.

125 kiểm thử Python đã qua. Năm trường hợp mới bao gồm chồng vật phẩm có hạn, túi đầy PvE/Boss và nhận lại một lần, biên nhận PvE A/B/A cùng rollback world-save, ranh giới 23:59:59 → 00:00 Việt Nam. Bộ 170 kiểm thử JavaScript từ M836 vẫn là mốc xác nhận frontend; đợt này chỉ đổi phiên bản cache.

Kiểm tra Chrome headless riêng trên staging: hiển thị 49 màn thường +44 màn khó qua 9 chương; 5 trang quân hàm; 4 tab trợ thủ và thực hiện tăng đúng một cấp bằng chip thật của QA; mở Boss thế giới. Bốn viewport gồm 390×844 và 844×390. Không lỗi JavaScript, không tài nguyên HTTP lỗi; không sử dụng tài khoản hoặc phiên trình duyệt production.

Đây là kiểm tra render/catalog và giao dịch nêu trên; không mô tả là đã đánh thắng tất cả 93 màn hoặc xác minh luật máy chủ Netzone không công khai. PvE tổ đội và vật phẩm có hạn hiện cũng bị chặn trong client tham khảo; không mở nhánh thiếu hỗ trợ máy chủ bằng giao diện giả.
