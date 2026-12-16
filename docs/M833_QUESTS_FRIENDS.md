# M833 — Nhiệm vụ và bạn bè Netzone

Bản phát hành: `bb-netzone-quests-20261216v1`.

Khung MainQuestesFrame/FriendsFrame và 13 component, 116 binding ảnh có nguồn/hash trong m833_social_catalog.js, được đối chiếu bằng phiên Chrome headless riêng tại https://netzone.id.vn/play. Không thao tác trình duyệt của người dùng.

- 98 nhiệm vụ nguồn có điều kiện máy chủ hiện hỗ trợ: 93 biến thể PvE (49 thường/44 khó), mốc chương và bốn nhiệm vụ đăng nhập/xếp hạng. Ghép thêm 58 mốc trưởng thành vào nhóm phụ: tổng 156 mục. Mốc trưởng thành dùng cùng receipt/claim với M831, không phát quà hai lần qua hai cửa vào.
- Thưởng vật liệu/trợ thủ, Bạc, Xu Khóa, thể lực và EXP dùng giao dịch SQLite và gói native thật. Nhiệm vụ đăng nhập nhận 100 thể lực một lần/ngày, các nhiệm vụ thường nhận một lần. Đổi ngày theo Việt Nam; kiểm tra thời hạn/cấp nguồn tại máy chủ.
- EXP/cấp nhân vật lưu riêng, dùng bảng CharLevelTemplate nguồn đến cấp 40, giữ tiến trình sau đăng nhập và checkpoint. Không thay cấp/EXP của tài khoản hiện có khi chưa nhận thưởng. Cập nhật CHAR_BASIC với ví, avatar, quân hàm và thể lực hiện tại.
- Tiến trình xếp hạng lấy trận đã kết thúc, chống trùng UUID, bỏ qua bỏ trận; lưu số hạ gục+hỗ trợ bền vững. Nhập lại lịch sử trận còn lưu và UUID/win của M831; không dựng lại số hạ gục cũ đã bị xóa khỏi lịch sử.
- Nút đi đến PvE chọn đúng chương/độ khó, không tự mở màn khóa. Giữ tiếp tế cũ tại nút riêng để không mất quyền lợi hiện hữu.
- Bạn bè: tìm toàn bộ tài khoản đã có nhân vật, thêm/xóa, danh sách chặn/bỏ chặn, mở chat riêng từ tên, mời phòng khi hợp lệ. Thêm/xóa/chặn có receipt chống lặp và dữ liệu thuộc người thao tác.
- Máy chủ chặn gửi riêng cả hai chiều khi một bên chặn, ẩn tin cũ/tin tổng của người bị chặn. Tìm kiếm không còn bỏ sót người chơi nằm ngoài 100 tài khoản mới nhất.

## Kiểm tra

Bộ Python kiểm tra quyền sở hữu, nhận lặp, rollback khi lỗi serialize, đầy thể lực, cấp/EXP native, tách thường/khó, UUID trận và danh sách chặn. Bộ JavaScript có các kiểm tra phiên/biên nhận chung; trình duyệt staging chạy tài khoản thử riêng, nhận thể lực thật, thêm/chặn bạn và thử bốn kích thước. Bài domain kiểm tra toàn bộ 98 reward plan bằng template thật, nhận đủ 98 bộ thưởng, xác nhận túi/ví/thể lực/EXP và từ chối nhận lại.

## Phạm vi chưa xác minh

Các bản đồ PvE đặc biệt/tổ đội ngoài catalog solo và luật máy chủ riêng (lịch reset các quest xếp hạng, sự kiện theo mùa, nạp) không được suy ra thành quyền lợi. Danh mục hiện tại chỉ dùng điều kiện có dữ liệu máy chủ xác thực. Đây là bản hoàn thiện nhóm nhiệm vụ/bạn bè, không phải tuyên bố toàn game đã giống 100% Netzone.

Kiểm tra cuối: 105 Python, 159 JavaScript trước đó và một kiểm tra hồi quy ảnh thưởng mới; trình duyệt đã chọn lần lượt đủ 156 mục, nhận thể lực, đi đến PvE, thêm/chặn bạn ở bốn kích thước, không lỗi JS. Bản vá v1 sửa nhánh render ảnh thưởng, cập nhật tĩnh không khởi động lại máy chủ.
