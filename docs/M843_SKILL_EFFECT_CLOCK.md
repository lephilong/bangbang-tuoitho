# M843 — nhịp phát hiệu ứng kỹ năng khi render chậm

Build `bb-skill-clock-20261217af`. Sửa frontend theo source hiện có.

## Chứng cứ và lỗi

Trích lại hai lớp từ TankLib.dat của dự án bằng FFDec 26.4.0:

- `asBasic.control.ProcessManager.onEnterFrame`: gọi `processNormal()` một lần. Chỉ hàng đợi `processExact()` có vòng lặp bù thời gian, giới hạn 24 lượt. `registProcessFunction` mặc định `param2=false`.
- `asBasic.view.ui.CMovieClipLite`: đăng ký `frameProcess` vào hàng đợi normal; mỗi lần gọi tăng `m_curFrame` một lần rồi kiểm tra hoàn tất/replay.

SHA-256 bản trích: ProcessManager.as `72b7978982bb7470b1325e090e6630a433ccdb99c3ab1d75d2c81a654cbc8c59`; CMovieClipLite.as `31c60c930fce88cac485e541530f7bd209af6ade4e0a08c687e3a9467f991922`. Các bản trích nằm tại `work/skill-clock-source` trong workspace nhiệm vụ.

`NativeEffectClock.sample` trước sửa cho phép nhảy bù tối đa 2 tick. Phép thử đi qua BattleEffects.add/draw với timeline ba frame: sau lần render cách 500 ms hoặc 30 giây, hiệu ứng bị kết thúc trước khi vẽ frame giữa. Kết quả trước sửa chỉ vẽ `[0]`, thay vì `[0,1]`. Đây là tái hiện pipeline phát hiệu ứng; không phải ảnh quay trực tiếp bản tham khảo.

## Sửa

Mỗi slot render mới tiến tối đa một normal tick, ghi phần thời gian bỏ qua vào droppedTicks. Hai lượt vẽ trên/dưới actor ở cùng timestamp dùng chung tick, không tiến trùng. Hiệu ứng không bị chạy bù nhiều frame khi máy khựng hoặc tab được kích hoạt lại.

Giữ quy tắc hoàn tất/loop và nhịp danh nghĩa 24 Hz đã dùng trong client; đây là cadence nguồn, chưa phải số FPS đo từ Flash tham khảo. Không đổi sát thương, cooldown, buff còn hiệu lực, vị trí actor hoặc quy tắc server. Các nhánh PNG/CAnimation và nguồn thời gian khác tiếp tục dùng consumer riêng.

## Kiểm tra

- Hai regression mới đi đỏ trước sửa, qua sau sửa; đi qua BattleEffects, không chỉ gọi helper thời gian.
- 13 phép thử buff replay cho Iron Man, Groot, Kakashi và journal đã cắt đều qua: thay buff cuối cùng phát lại, nhiều instance chia sẻ movie, cập nhật timer giữ movie, REMOVE+ADD cùng batch tạo movie mới. Đây là kiểm tra bằng gói mô phỏng theo schema nguồn.
- Bộ tổng thể 184 JavaScript qua. Backend không đổi.
- Trận PvP trên database staging, hai QA riêng: cả hai render được trận; sau bắn/dùng phím E và tạo khựng JS 500 ms, normal tick tiến 41→42 (delta=1), đã có 4 hiệu ứng phát. Bảng điểm, chat phòng và tín hiệu phe qua; không lỗi JS. Đây là kiểm tra trên bản HTML5 của dự án, không phải trận ở Netzone.
- Có lượt chạy tự động dừng ở thao tác phòng còn busy/chưa sẵn sàng trước khi vào trận. Chưa đánh dấu nguyên nhân hay cách khắc phục đường này đã được xác minh; kết quả timing ở trên lấy từ lượt đã vào trận thành công.

## Phần chưa được đối chiếu

Đợt này sửa cơ chế timing chung có bằng chứng ActionScript. Không khẳng định đã đối chiếu trực tiếp từng kỹ năng/skin trên game tham khảo. 52 SWF nguồn của đợt khảo sát Iron Man/Groot/Kakashi có 6 file chứa sprite con và 1 file có script; việc có tài nguyên hoặc catalog ready chưa chứng minh mọi tổ hợp mask/filter/child timeline giống Flash. Các phần này và luật máy chủ riêng chưa đủ nguồn tiếp tục được ghi là chưa xác minh; không tự thay bằng hiệu ứng của tank khác.

Đã phát hành nóng 2 file frontend, không restart dịch vụ game. Origin/public xác minh SHA-256, gzip, build và health. Trình duyệt ẩn danh kiểm tra đăng nhập và import module đang phát hành: các mốc `[0,500,500,1000]` trả tick `[0,1,1,2]`. Không đăng nhập tài khoản production của người dùng. Staging tạm đã dừng.
