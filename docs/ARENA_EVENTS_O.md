> Lịch Santa/quà tại tài liệu này là lịch sử bản o. Xem [bản p](ARENA_EVENTS_P.md) cho thay đổi và giới hạn hiện tại.

# Map81/Santa và hiệu ứng Bóng lửa — bb-arena-20261219o

Map81 đã chơi được trong cùng hàng chờ Giải đấu vui vẻ. Map130 chưa khôi phục
được: đường dẫn data130.map đã kiểm tra không có tệp dùng được. Ảnh stage130
trong gói offline là ảnh “Hoang Dã Đại Bí Cảnh”, không phải bản đồ Bóng lửa.
Không dùng ảnh này để tuyên bố đã khôi phục map130.

## Đã đối chiếu và triển khai

- Activity 3 và 5 đều ghi `szParam1=80:50,81:50`. Máy chủ chọn bản đồ theo
  đúng hai trọng số này rồi đóng băng bản đồ/điều kiện vào trận.
- Map81: nền 1656×1656, minimap, 120 vật thể, 6 điểm bắt đầu, đường đi NPC
  từ data81.map. SHA256 map:
  `28908f9238728acd63feb4c95ff9c0c7e09b380e4d80ab53dd7ce46865a45485`.
- Santa appearance1158/body4776 dùng ảnh gốc shengdanlaoren_body.png:
  1200×1200, 8 hướng × 8 khung, ô 150×150, offset -75/-75. Không dùng skin
  của tank khác thay Santa. HP âm là sentinel bất tử; thanh HP được ẩn theo
  iLifeShowType=1. Bốn NPC bò dùng template2417 và dữ liệu nguồn.
- Chuỗi kỹ năng/Effect đặt thẻ của Santa được đọc trực tiếp từ các bảng:

| Template | Kỹ năng | Effect | SceneItem | Điểm trên ảnh | iFireInterv |
|---|---|---|---|---|---|
| 2421 | 1000068 | 10000681 | 400 | 5 | 1000ms |
| 2422 | 1000067 | 10000671 | 401 | 10 | 2000ms |
| 2424 | 1000070 | 10000701 | 402 | 20 | 3000ms |

- Bóng lửa: bổ sung SWF gốc fxstart_huoqiushu.swf cho exhibit59401–59403
  và âm thanh tianmahuixingquan.mp3. Atlas chuyển đủ 18 khung, 24fps, đã
  kiểm tra biên cắt từng khung, gắn với hash SWF gốc. Chưa so pixel với
  Flash đang chạy; không xem kết quả xuất JPEXS là chứng minh parity tuyệt đối.
- Tốc độ bóng dùng nBulletRefreshFrame=1 và normalTick 1000/24ms thay cho
  hằng số 80ms. Tải tài nguyên mới theo trận; không tải Santa khi vào map80.
- Bổ sung metadata đầy đủ cho vật thể quà2031, sửa lỗi renderer đọc iType
  khi map81 có vật thể chưa nằm trong catalog cũ.

## Cấu hình riêng/chưa xác minh

- Map80 tối đa 8, map81 tối đa 6 người theo số điểm bắt đầu đã đọc được.
  Đây là giới hạn của bản triển khai, chưa xác minh giới hạn máy chủ gốc.
- Chưa có bộ xử lý AI suicide01_ai gốc và điều kiện chuyển wave. Bản này
  cho Santa tuần tra theo đường nguồn (được ra khỏi khối chặn đi bộ trung tâm tại điểm sinh của chính NPC), đọc năm mốc 30/40/50/100/160 giây
  theo thời gian tuyệt đối từ đầu trận; Santa mới thay Santa trước. Không
  khẳng định đó là cách diễn giải wave của máy chủ gốc.
- Thẻ Santa hiện đặt tại vị trí NPC; chưa khôi phục cách chọn tọa độ/góc
  ném trong phạm vi 120 và animation ném quà. Thẻ vẫn có hạn tồn tại/bán
  kính nhặt/giới hạn số lượng của bản thử nghiệm, máy chủ quyết định nhặt.
- Ba viên bóng tỏa vẫn là ba projectile thật. Hiệu ứng niệm/âm thanh được
  gộp trong cửa sổ 500ms cho cùng người bắn để tránh chồng ba bản; đây là
  xử lý hiển thị riêng, không sửa damage/va chạm của ba viên.
- Vẫn thiếu data130.map, ảnh bóng lớn/mạnh, timeline bướm1233 và ngoại hình
  nhìn thấy được của NPC2406. Bóng lớn/mạnh tiếp tục dùng ảnh tạm đã công bố.
- Lực đẩy, Hố đen, vùng dung nham trên map34, một số hệ số Space, xác suất
  rơi/bounty và quà Ruby/sắt giữ cấu hình riêng đã nêu trong bản n. Bản đồ
  Fireball hiện vẫn là map34 thử nghiệm, không phải map130.

## Kiểm tra

- 219 lượt Python, 1 bỏ qua do fixture native local; 280 ca JavaScript đạt.
- DB sao chép riêng: map80/8 người, map81/6 người, Fireball/10 người; kiểm
  tra điểm, thẻ, miễn nhiễm Santa, năm lần sinh/thay Santa, khôi phục các
  NPC đang sống/đã thay, thưởng và EXP. Nhận 24 thư, nhận lại không cấp trùng.
- Chrome headless riêng: ba bản đồ vẽ được, không lỗi hash/tài nguyên;
  cast Bóng lửa thật sự chạy timeline18 khung. Các bảng sự kiện chạy ở 390px,
  kiểm tra đăng nhập và chặn tìm trận ngoài giờ nguồn. Thử renderer dùng
  snapshot từ dịch vụ riêng và một fire packet trình bày; không đo ping máy người dùng.
- Kết quả chi tiết và các đường dẫn map130 không dùng được nằm trong
  [ARENA_EVENTS_O_VALIDATION.json](evidence/ARENA_EVENTS_O_VALIDATION.json) và
  [ARENA_MAP130_PROBES_O.json](evidence/ARENA_MAP130_PROBES_O.json).

Khi kiểm tra đầu lượt này, website trả HTTP200 nhưng còn chạy
bb-source-extras-20261219i; bản n chưa được triển khai do còn hai kết nối
native. Bản o thay hàng chờ bản n và chỉ được triển khai sau ba lần kiểm
tra không còn kết nối, cách nhau 15 giây; có backup code/DB và health/hash
checks. Không đưa DB QA lên production. Trạng thái cuối lượt nằm trong
[ARENA_EVENTS_O_DEPLOYMENT.json](evidence/ARENA_EVENTS_O_DEPLOYMENT.json).
