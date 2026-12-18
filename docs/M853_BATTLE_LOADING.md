# M853 — tải trận 5v5, bộ nhớ ảnh và độ trễ

Bản công khai `bb-battle-20261218au` đã đối chiếu 20 tệp web, 248 kiểm thử JavaScript và 2 kiểm thử Python trên môi trường có dữ liệu. Trong lần chơi cuối trên website, từ khi bấm Xuất chiến đến khi vào được trận mất 14,32 giây. Không có lỗi JavaScript, tệp thiếu hoặc sai hash trong lượt đó. Đã thử lại nhóm tank báo thiếu âm trúng đạn ở bản trước. Đường dẫn thay thế đã kiểm hash và giải mã thành công.

Tám lần đo ping game trong trận có trung vị 146,3 ms và đỉnh 216,3 ms. Kết nối WebSocket đối chứng cùng lúc có 42 mẫu, trung vị 131,2 ms và đỉnh 164,3 ms. Hai phép đo dùng kết nối khác nhau, không thể dùng phép trừ hai trung vị để xác định thời gian xử lý của máy chủ. Ở mẫu cuối, 95% khung hình trong cửa sổ thống kê cách nhau tối đa 16,6 ms, còn 99% cách nhau tối đa 41,7 ms. Vẫn còn những lúc giật ngắn.

## Cách đo

Dùng Chrome chạy riêng với tài khoản kiểm thử, map Robo – Star Wars, một người chơi và chín bot. Đo từ lúc bấm Xuất chiến đến khi nhận scene và vẽ hơn 10 khung hình. Đội hình ngẫu nhiên khác nhau giữa các trận. Các số dưới đây mô tả những lượt chạy ngắn, không đại diện cho mọi mạng hoặc mười người chơi thật.

Để so cùng đội hình, nạp cùng dữ liệu scene vào trang tĩnh trên tên miền công khai. Dùng JavaScript từ bản cũ `f6b4549` hoặc bản mới trong trình duyệt kiểm thử và tải tài nguyên từ website. Mỗi lượt có ngữ cảnh trình duyệt mới. Thời gian này gồm tải danh mục, đọc và kiểm hash tài nguyên, giải mã và nạp trước texture. Thời gian chờ ghép phòng và máy chủ cho vào trận được đo riêng trong kịch bản chơi thật.

| Chỉ số với cùng đội hình | Trước | Sau |
|---|---:|---:|
| Hai lượt chuẩn bị trên web | 17,91 và 18,47 giây | 11,52 và 12,14 giây |
| Yêu cầu tài nguyên | 683 | 448 |
| Dữ liệu truyền | 103,26 MB | 103,09 MB |
| Ảnh đã giải mã | 765–768 MiB | 371 MiB |
| Texture nạp trước | 765–768 MiB | 256 MiB |
| Số lần đẩy ảnh ra khỏi bộ nhớ lúc tải | 141–142 | 0 |

Hai phép đo trước và sau dùng đường truyền thật, có thể chịu ảnh hưởng của cache CDN. Không quy mức chênh lệch thời gian cho riêng một thay đổi. Tại môi trường thử qua đường hầm SSH, cùng đội hình đã có lượt 25,14 giây trước và 26,48 giây sau khi chạy tải song song. Dung lượng ảnh và chất lượng đường truyền vẫn ảnh hưởng lớn.

## Những thay đổi cần giữ khi bảo trì

- Bắt đầu đọc danh mục khi vào PvP. Không dựng lại danh sách tank khi khóa chọn. Dùng ảnh nhỏ trong lúc đợi hoạt ảnh, tránh tải lại cả bảng ảnh lúc đóng màn chọn.
- Gộp 232 ảnh HUD bất biến. Chạy `python tools/build_m853_hud_pack.py` trên cây www đầy đủ để tạo lại, rồi cập nhật hash trong `m7_assets.js`. Nếu gói không dùng được, game vẫn kiểm từng tệp ở URL gốc.
- Bản đồ và hình tank được ưu tiên. Tải đồng thời HUD, vòng sáng, âm thanh và kỹ năng. Giới hạn dữ liệu ảnh nén giữ trong trận ở 96 MiB, gồm tối đa 12 MiB cho các trang phụ của kỹ năng theo khoảng cách. Tải bổ sung có thể tăng thời gian đợi trước trận để giảm tranh chấp đường truyền khi chơi.
- Giới hạn mềm của texture WebGL là 384 MiB. Giữ trang đang dùng ở khung hiện tại và khung trước. Các dải ảnh kỹ năng lớn chỉ cần tải vùng đang vẽ lên GPU. Cache tối đa 24 vùng hoặc 8 MiB, thêm một điểm ảnh biên để nội suy.
- Tên bản đồ xuống dòng giữa hai đội, ảnh đồng đội chừa khoảng trống cho Chat. Căn lại mô tả và giá trong shop, thông tin trang và trạng thái trong gara. Hiện chữ kết quả ngay và chỉ giải mã hình thắng hoặc thua cần dùng. Nếu hình đến sau giai đoạn tiêu đề, lượt đó chỉ có chữ.
- Máy chủ Linux ARM64 dùng module có kiểm tra hash và tự kiểm lúc khởi động. Tối ưu vòng lặp bot và tra cứu hiệu ứng của từng nhân vật. Chạy `python -B tests/test_battle_budget.py` với BB_DATABASE trỏ vào bản sao dữ liệu kiểm thử. Dòng gói tin trong 600 tick với seed cố định trùng bản gốc. Thời gian mô phỏng khoảng 6,5–6,6 giây ở cả hai bản. Chưa đo được mức tăng tốc đáng kể ở phép thử này. Các nền tảng khác tiếp tục dùng cơ chế dự phòng nếu thiếu binary phù hợp.

## Kiểm tra và giới hạn

- Chạy `python tools/check_m853_distance.py https://bangbang.goltong.io.vn/html5/` với Chrome và Playwright để kiểm tra 12 hình của bullet_yemo_e. Bốn mẫu góc thẳng trùng từng pixel, tám mẫu xoay lệch tối đa 2/255 trên mỗi kênh. Thời gian gọi vẽ lần đầu của từng vùng đã giải mã không bao gồm thời gian tải và giải mã.
- Bản `at` có hai trận Chrome thường mất 22,46 và 14,02 giây với đội hình khác nhau. Lần sau dùng lại 247 tài nguyên, vẫn nhận khoảng 93 MB. Mẫu chạy có đo riêng WebSocket mất 23,05 giây và đạt đỉnh ping 203 ms. Bản `au` sửa thêm trường hợp tra đường dẫn âm thanh cũ sau khi HUD đã giải mã đúng âm thanh thay thế.
- Kiểm tra màn tải ở 1846×900, 1280×800, 1000×600 và 844×390. Kiểm tra sảnh, gara, shop, PvE và trợ thủ với chiều rộng 1366, 844 và 390. Chưa bao phủ mọi cửa sổ phụ, skin, thiết bị, trận đông người thật hay tải đồng thời nhiều phòng.
- Không sửa cách tính RTT. Đọc mẫu ping của game riêng với ping WebSocket đối chứng. Các đợt nghẽn đường truyền và khựng khi giải mã kỹ năng mới vẫn có thể xảy ra. Xem [số liệu đo](evidence/M853_PUBLIC_BATTLE.json).
