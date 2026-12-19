> Báo cáo tiếp theo và phần diễn giải nguồn đã làm rõ: [bản q](ARENA_EVENTS_Q.md).

# Santa wave và quà bay — bb-arena-20261219p

Bản p tiếp tục bản [o](ARENA_EVENTS_O.md). Map130 vẫn chưa có geometry dùng được;
Bóng lửa tiếp tục dùng map34 thử nghiệm. Chưa đạt tương đương hoàn toàn bản gốc.

## Dữ liệu nguồn đã bổ sung

- Đối chiếu các lớp `NpcCreateRule`, `WaveStartScript`, `ScriptType` và
  `ScriptTool` trong client nguồn thường. `waveIndex` là trường riêng của mỗi
  bản ghi sinh NPC; lệnh 5 xóa điểm sinh, lệnh 6 hiện hội thoại. Client không
  cung cấp điều kiện chuyển wave phía máy chủ.
- Đọc DialogTemplate3101–3105: thời gian trễ lần lượt 50/100/160/40/30 giây,
  thời gian hiện 5 giây. Lời thoại được dịch sang tiếng Việt.
- Tìm được `libao.png` gốc từ BangBang_Offline: 720×120, sáu khung, 16.492 byte.
  SHA256 `1d9f2c1f998e4c288c739392094f846b0253fb39ec20173e2dccb839fcea040a`.
  Gắn vào exhibit316, giữ kỹ năng nguồn 1000068/1000067/1000070, tầm 120 và
  thời gian bay 1000ms. Hiệu ứng xuất phát/đáp dùng các SWF nguồn đã có.
- Dữ liệu mới tải riêng theo map81; map80 không tải ảnh quà Santa.

## Hành vi thực hiện

- Lịch sinh NPC/hội thoại tính từ đầu wave của từng bản ghi. Không cho wave
  tương lai sinh cùng wave hiện tại. Đổi wave ngừng lịch wave trước.
- Wave2 ngừng sinh và hồi sinh bò tại điểm10/14/17/20; bò đang sống vẫn tồn tại.
- Máy chủ phát projectile quà thật, chỉ tạo thẻ điểm sau khi quà đáp. Giới hạn
  24 tính cả thẻ trên đất và quà đang bay; không thể nhặt quà giữa chuyến bay.
- Kết nối lại khôi phục quà ở vị trí giữa đường, giữ thời gian còn lại. Lưu/khôi
  phục trận đổi mốc đồng hồ vẫn giữ wave, hội thoại, điểm sinh đã khóa và quà
  đang bay; quà đáp một lần.
- HUD hiện wave và nhãn lịch thử nghiệm, hiện hội thoại đúng thời gian nguồn.
  Gói trình bày vẫn chỉ đọc, có giới hạn trường, số lượng và chiều dài chữ.

## Cấu hình riêng và phần chưa xác minh

- Chưa tìm được server `suicide01_ai` hoặc điều kiện chuyển wave. Bản thử
  giữ thời lượng 240 giây theo MapTemplate và chuyển wave ở giây0/120/180.
  Vì vậy bản ghi Santa2422/hội thoại3103 ở wave1+160 giây bị hủy sau khi
  rời wave1; chưa xác minh bản gốc xử lý bản ghi này trong điều kiện nào.
  Bản thử có bốn lần sinh Santa ở giây50/100/160/210, không nhận là năm lần
  sinh gốc hay luật chuyển wave gốc.
- Thay Santa khi đổi wave hoặc có Santa mới. Chọn đều một trong 16 hướng
  có điểm đáp đi bộ được ở tầm120. Tuần tra theo đường nguồn, cho Santa ra
  khỏi khối chặn trung tâm tại điểm sinh. Các lựa chọn này là chính sách riêng.
- Lệnh xóa điểm sinh đã xác minh tên/mã nguồn; việc giữ bò đang sống là cách
  xử lý của bản triển khai, chưa đối chiếu máy chủ gốc.
- GitHub path history của data130 và hai ảnh bóng lớn/mạnh không có commit;
  các cấu hình geometry hiện có trên máy chủ không có map130. Những URL cũ
  thất bại được giữ trong báo cáo o. Không dùng ảnh Hoang Dã gắn nhãn stage130
  làm bản đồ Bóng lửa.
- Vẫn thiếu data130.map, ảnh bóng lớn/mạnh, timeline bướm1233, ngoại hình51
  cho NPC2406 và phép so pixel với Flash gốc đang chạy. Các xác suất/đẩy lùi/
  dung nham/quà riêng của bản n/o vẫn là cấu hình riêng đã công bố.

## Kiểm tra và xuất bản

225 bài Python chạy qua (1 bỏ qua), 281 bài JavaScript đạt. Đã chạy trận
map80/8 người, Santa/6 người, Bóng lửa/10 người trên DB QA riêng; kiểm tra
24 thư thưởng nhận đúng một lần, lưu/khôi phục quà bay khi đổi mốc đồng hồ,
điểm sinh bò ngừng hồi và hồi sinh người chơi. Trình duyệt riêng vẽ đủ ba
map, không thiếu tài nguyên/sai hash/lỗi JS; ảnh quà sáu khung và SWF đáp
thực sự được vẽ. Bảng sự kiện kiểm tra ở 390px; đã sửa dòng BXH tên dài tràn
khung. Các phép thử này không chứng minh parity pixel với Flash gốc.

Kết quả được lưu trong [ARENA_EVENTS_P_VALIDATION.json](evidence/ARENA_EVENTS_P_VALIDATION.json).
Nguồn và phần chưa xác minh nằm trong [ARENA_SANTA_SOURCE_P.json](evidence/ARENA_SANTA_SOURCE_P.json).
Trạng thái GitHub/website nằm trong [ARENA_EVENTS_P_DEPLOYMENT.json](evidence/ARENA_EVENTS_P_DEPLOYMENT.json).

Website chính vẫn chạy build i tại lần kiểm tra đầu lượt; bản o chưa được triển
khai vì còn hai kết nối game. Bản p thay hàng chờ o, chờ ba lần kiểm tra không
còn kết nối, cách nhau 15 giây, tối đa 24 giờ. Có kiểm tra hash, backup code/DB,
health check và rollback code. Không đưa DB thử nghiệm lên production. Việc
xếp hàng không đồng nghĩa đã triển khai; đọc bằng chứng trạng thái mới nhất.
