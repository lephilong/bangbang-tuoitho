# M836 — Khung Guild Netzone và lối vào từ sảnh

Bản phát hành `bb-netzone-guild-20261216y`.

Phục hồi CorpsFrame/ClanMyInfo từ descriptor Netzone công khai (11 component, 163 binding ảnh); ảnh được sao chép cục bộ và kiểm tra SHA-256. Vị trí bảng thành viên, thông tin, nút tạo Guild/Team, cống hiến, kỹ năng và thanh dưới theo khung gốc. Bảng quản lý dùng Box1 gốc; các thao tác tiếp tục đi qua máy chủ hiện hành.

- Thêm lối vào Guild có thể bấm ở cột bên sảnh, dùng ảnh nút gốc. Nút Guild trong descriptor thanh dưới vốn bị ẩn. Biểu tượng thư tại thanh dưới nay mở đúng Hòm thư, theo route Netzone, thay vì bảng xếp hạng.
- Có tìm kiếm, trang/chỉ hội có thể vào, vào nhanh hội mở tự do trong danh sách hiện tại. Không chặn nhầm mọi hội có điều kiện điểm hạng dương; máy chủ kiểm tra điểm hạng thực tế khi xin vào.
- Giữ lời mời vào Guild/chuyển Team, quản lý theo quyền, tạo Team, nâng cấp Guild, đóng góp, nghiên cứu/học/trang bị kỹ năng. Quà Guild/mua lại vẫn đóng như phần không có dữ liệu máy chủ của bản tham khảo.
- Sidebar có người online, bạn bè và thành viên hội từ dữ liệu thật; mở chat riêng. Dùng chung module chat đã có chống phản hồi cũ và nhận trùng với sảnh.
- Input/nút gửi chat co đúng chiều rộng còn lại cạnh dock; dọn observer, timer và callback khi rời màn hình. Không còn canvas trống che nút đóng góp hoặc bảng thành viên che nút Team. Nút thay đổi trạng thái khóa trong lúc chờ máy chủ.

Kiểm tra: 120 Python từ M835, 170 JavaScript (gồm route thư, quyền Guild, callback chat sau dispose và toàn bộ binding ảnh). Chrome headless riêng trên staging: hai tài khoản tạo Guild, mua thẻ bằng tiền thật của QA, mời và nhận lời mời; khách không có quyền quản lý; cống hiến 100 Bạc nhận 10 điểm, quỹ Guild +3 và Team +7 theo luật hiện hành; gửi chat; mở đấu Guild. Kiểm tra bốn viewport, gồm 390×844 và 844×390. Không đăng nhập tài khoản production của người dùng.

Không thay luật máy chủ riêng của Netzone hoặc tự tạo phần thưởng cho nhánh đóng. Phát hành chỉ giao diện, không khởi động lại tiến trình game.
