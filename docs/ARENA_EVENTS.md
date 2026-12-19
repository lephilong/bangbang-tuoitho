# Giải đấu vui vẻ và Bóng lửa — bb-arena-20261219n

Tài liệu này ghi nhận bản n. Bản mới hơn có map81/Santa và hiệu ứng niệm
Bóng lửa: xem [ARENA_EVENTS_O.md](ARENA_EVENTS_O.md).

Bốn phiên Activity 3, 5, 403, 404 có hàng chờ và trận chơi thật. Đây là
bản triển khai theo source client hiện có, kết hợp cấu hình thử nghiệm máy chủ;
không tuyên bố đã khôi phục toàn bộ luật thương mại gốc.

## Phần có bằng chứng nguồn

- Activity 3/5: hằng ngày 13–14h và 19–20h Việt Nam, cấp 3.
- Activity 403/404: thứ Hai/Tư/Sáu 12–13h và 17–18h, cấp 8.
- Happy dùng điểm cá nhân; native S1573 có uint16 số hàng, mỗi hàng uint32
  accountId + int32 điểm theo đơn vị 1/1000. Hòa điểm: accountId tăng dần.
  Điểm không dương không có hạng, theo BattleTool.getHappyScoreRank.
- Bạc/EXP ba trận Happy đủ điều kiện đầu ngày: 1000/186, 900/177, 800/168.
- Bản đồ Happy 80 và 81 được đọc hết tới EOF theo MapDataTool và các chunk
  version 1006. Bản chạy hiện dùng 80 (Nông trường), kích thước 1656×1656.
  Map80 SHA256: `7eecff52c2e15a313e0fdb7f359bb0e5261b6c6cd9fa13c6eaea0fc9586ab60a`.
- Đường đi, điểm sinh, bảng chỉ số cũ, hồi sinh và ngoại hình NPC Happy
  2404/2405/2407/2408/2409 lấy từ source. AI không phản công, chỉ tuần tra.
- Fireball: 8 tank/tuần, hạn mức loại 1/1/3/1/1/1, trọng số TankActParam;
  đồng đội được trùng tank. Buff 10401211 tăng HP 200%.
- Q 1040061–1040101: thông số tầm 528, hồi 8 giây, thời gian bay/biến thể
  theo bảng; bóng nhanh 100ms, ba lượt. Sát thương 5% HP tối đa trước khiên.
- Dung nham 15% HP tối đa/giây, chậm 50%; Q được phép qua riêng khóa
  dung nham 10400313, các khóa khác vẫn có hiệu lực.
- Sáu Space: Dịch chuyển, Tăng tốc, Hố đen, Phản xạ, Móc kéo, Sóng biển.
  Thông số biết được lấy từ Skill/Buff; hệ số thiếu nêu dưới đây.
- Chín tài nguyên mới chỉ lấy từ đường dẫn công khai dạng thường, có hash
  và URL nguồn trong [ARENA_EVENT_ASSETS.json](evidence/ARENA_EVENT_ASSETS.json).
  Móc kéo/Sóng biển dùng lại atlas gốc đã chuyển đổi trong catalog hiện có.

## Cấu hình riêng đang áp dụng

Các cấu hình này hiển thị trong bảng sự kiện trước khi tìm trận, đồng thời
được đóng băng vào từng trận để thay đổi cấu hình không sửa luật trận đang chơi.

| Phần | Chính sách thử nghiệm |
|---|---|
| Ghép trận | Happy 2–8; Fireball 2–10 người thật. Đủ tối thiểu chờ gom 8 giây; đủ tối đa mở ngay. Không bot; hàng chờ 180 giây, ràng buộc thế hệ kết nối native. |
| Happy | Chọn map80; 240 giây theo bảng Map, dù header file CF4VN ghi 300 giây. Hồi sinh 5 giây. Vật cản thường theo luật chung 4 đòn hiện có. |
| Thẻ Happy | Vật cản 35% rơi 5 điểm. NPC 15% mỗi lần bị đánh có credit hợp lệ, cách tối thiểu 750ms; giá trị thẻ theo ảnh 10/20/30/40. |
| Hạ hạng cao | Chỉ người đang có điểm và xếp trên mới có bounty: 10 + floor(10% điểm nạn nhân), tối đa 50; không trừ điểm nạn nhân. |
| Vật phẩm | Tối đa 24; tồn tại 20 giây; nhặt 48px và phải thông đường. Nếu cùng nhặt, objectId nhỏ hơn được ưu tiên. |
| Tuần Fireball | Chọn có trọng số, không lặp, theo hạn mức từng loại; lưu bền theo tuần bắt đầu thứ Hai VN. Phải sở hữu vĩnh viễn ít nhất một tank của tuần. |
| Arena Fireball | **Map34 Tiền Đồn Cực Địa với bốn vùng dung nham riêng; không phải map130.** 300 giây hoặc 25 hạ gục, hồi sinh 5 giây. |
| Đẩy lùi | 240px + tối đa 240px theo HP thiếu của người bắn; bóng mạnh/Sóng ×2; 960px/s, va tường. |
| Bóng tỏa | Ba góc -22,5/0/+22,5 độ; chưa xác minh cách diễn giải iMultiParam=45 của máy chủ gốc. |
| Rơi Fireball | Hai đạo cụ mỗi 7 giây, 10 loại đồng xác suất. Q mạnh một lượt, Q nhanh ba lượt; chết mất đạo cụ. |
| Space | Một lần dùng, giữ CD còn lại/tối thiểu 10 giây. Hố đen 2 giây, bán kính 288, kéo 60px/200ms; Móc kéo trúng mục tiêu đầu, bề rộng 96px; Sóng 5% HP + đẩy ×2. |
| Phản xạ | Chặn đạn thường và bóng lửa, trả tối đa một lần; chặn phản đòn lặp, tối đa 8 yêu cầu trả/tick, mỗi người 250ms với đạn thường. |
| Thưởng | Ba trận đầu/ngày/chế độ, ≥60 giây, tất cả vào trận và không ai bỏ. Happy hạng 1/2/3/còn lại: 40/30/20/10 Ruby + cùng số sắt, thêm Bạc/EXP nguồn. Fireball: 20 Ruby + 20 sắt. Qua Hòm thư, không tăng rank. |

Quyết toán dùng transaction chung của trận, UUID chống lặp, outbox Hòm thư
có retry và EXP đi cùng transaction nhận thư. Không nhận kết quả, điểm, đội
hình hay danh sách tank từ HTTP của trình duyệt.

## Chưa xác minh hoặc chưa bật

- Chưa có server gốc cho công thức điểm, xác suất rơi, thưởng Ruby/sắt,
  cách chọn tuần, công thức lực đẩy và một số hệ số Space.
- Chưa có dữ liệu bản đồ Fireball 130 chạy được. Không dùng tên map130
  cho map34 để tạo ấn tượng đã khôi phục bản đồ gốc.
- Chưa có ảnh bóng lớn/mạnh từ đường dẫn thường đã kiểm tra: tạm dùng ảnh
  bóng thường (bóng lớn phóng to). Timeline thường đang 80ms/khung, chưa
  xác minh tốc độ gốc. Dung nham/Hố đen/nhãn đạo cụ vẽ bằng lớp hiển thị riêng.
- Chưa tái tạo sóng NPC đầy đủ; chỉ dùng bản ghi sinh đầu tiên mỗi điểm,
  tối đa một NPC/điểm rồi hồi sinh theo source. Map81 (Santa) chưa bật.
- NPC2406 trỏ appearance51 không có thân/pháo trong source đang có, chưa
  cho xuất hiện để tránh mục tiêu vô hình. Bướm trang trí 1233 chưa chuyển timeline.
- 23/23 mục trong danh sách có handler không có nghĩa mọi mục đã giống
  hoàn toàn bản gốc. Thể lệ mỗi mục tiếp tục phân biệt dữ liệu nguồn/cấu hình riêng.

## Kiểm tra và phát hành

- Bộ kiểm tra Python: 217 lượt, 1 bỏ qua do fixture native local.
- Bộ kiểm tra JavaScript đầy đủ: 277 ca đạt; có ca kiểm tra Q qua khóa dung nham. Xem
  [ARENA_EVENTS_VALIDATION.json](evidence/ARENA_EVENTS_VALIDATION.json).
- Trên DB sao chép riêng: Happy 8 người, Fireball 10 người, native entry,
  NPC/thẻ/bounty/hồi sinh, damage/lava/Q/6 Space, checkpoint, 18 thư nhận
  thành công và nhận lại không cấp trùng; EXP Happy nhận đúng một lần.
- Chrome headless riêng: cả bốn bảng, auth, lịch đóng, 390px, không lỗi JS;
  snapshot thật từ dịch vụ được giải mã và vẽ bằng renderer game, không lỗi
  hash/thiếu tài nguyên. Đây không phải đo ping/FPS trên máy người dùng.
- Phát hành gộp các bản j/k/l/m/n. Giữ điều kiện ba lần liên tiếp không còn
  kết nối native, cách nhau 15 giây; sao lưu code/DB, kiểm tra hash/gzip và
  health, có rollback code. Không chép DB thử nghiệm vào production.

Chạy lại kiểm tra native trên DB QA: `python tools/verify_arena_events_runtime.py --seed /path/to/qa.sqlite3 --output /tmp/arena-proof.json`. Tool chỉ mở seed đọc, sao chép vào thư mục tạm rồi tạo tài khoản QA trong bản sao.
