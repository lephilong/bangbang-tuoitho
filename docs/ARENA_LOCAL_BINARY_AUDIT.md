# Rà gói local cho Bóng lửa và Santa

Lượt này rà dữ liệu Bang Bang ở ổ E theo ba nhóm SWF, PAK và Unity/WebGL. Kết quả mới xác minh được thứ tự client xử lý thông báo đợt Santa. Chưa có tệp bản đồ dùng được cho map 130 hay mã máy chủ quyết định khi nào Santa chuyển đợt. [Trang kiểm thử trên website](https://bangbang.goltong.io.vn/html5/arena-test.html)

## Phạm vi rà gói

| Nhóm | Phạm vi đã kiểm tra | Kết quả |
| --- | --- | --- |
| SWF | Phân loại đầu tệp của 15.312 mục. Đọc và tìm chuỗi trong 14.883 tệp FWS/CWS và 2 tệp ZWS, khoảng 2,01 GB sau giải nén, giới hạn 16 MiB mỗi tệp. | Chưa thấy tên hoặc mã tài nguyên của map 130 hay tên script AI Santa trong phần đã đọc. Còn 234 mục có đầu tệp dạng khác hoặc chưa nhận dạng, 13 ZWS chưa đọc được theo giới hạn, 29 FWS/CWS vượt giới hạn và 151 FWS/CWS lỗi đọc, nén hoặc độ dài. |
| PAK | 116 tệp, tổng 68.563.089 byte, trong client Windows và launcher. Cả 116 có header kiểu Chromium v5. Đối chiếu định danh nội dung và chuỗi thô. | Đây là các gói tài nguyên trình duyệt, gồm tài nguyên giao diện và ngôn ngữ. Phần chuỗi nhìn thấy không chứa tên map 130 hay mã AI đang tìm. |
| Unity/WebGL | Kiểm tra 19 tệp vật lý trong năm thư mục build. Đọc cấu trúc thư mục ngoài của 6 gói UnityWebData, tìm chuỗi thô trong 4 WASM, 3 UnityFS, 3 metadata IL2CPP và các gói UnityWebData. Ba mục ở dạng khác hoặc chưa nhận dạng. | Các bản WebGL có bản sao trùng byte và cũng có các build khác nhau. Bảng thư mục ngoài liệt kê gói Unity và metadata, chưa thấy mục map 130 hay nguồn luật wave. Ba bản UnityFS chỉ được tìm chuỗi nhìn thấy được, chưa diễn giải hết nội dung nén bên trong. |
| ZIP và APK | Liệt kê thành viên của 2 ZIP và 2 APK có sẵn. | Chưa có mục mang tên map 130, XML editor hoặc tên lưu tương ứng. |

Các phép tìm chuỗi dùng tên chính xác và dạng UTF-16LE. Kết quả rỗng chỉ áp dụng cho phần đã đọc. Lượt rà chỉ đọc dữ liệu ở ổ E và dùng thông tin có sẵn trong các gói nhận dạng được.

## Map 130 Bóng lửa

Manifest local có cả dữ liệu chạy và đường XML của trình sửa map. Log tải cũ ghi cả hai trả 404. Trình kiểm kê tên tệp không gặp hai tên thường hoặc hai tên đã ánh xạ trong cây đang rà.

| Tên logic | Tên lưu theo manifest |
| --- | --- |
| data130.map | 9f52f89c383ac78421a247ed546787bc.map |
| data130.xml | ca18b6f5f2d88b3b4767da5a90be31d3.xml |

Các mục kiểm chứng trong kho local nằm ở bangbanglight_cache/live_data/fileList_decoded.xml dòng 68061–68066 và official_rez/_download_failures.log dòng 10283–10284. Lượt kiểm kê trước đã đọc đầu tệp của 516 mục đuôi .map và không gặp ID 130 trong 183 mục khớp định dạng map đã biết. Bảng map vẫn xác nhận tên và luật chung của map 130. Phần hình học, điểm sinh và vùng va chạm chưa xác minh. Bóng lửa trên website hiện dùng map 34 thử nghiệm. [Báo cáo rà nguồn trước](ARENA_SOURCE_REVIEW_R.md)

## Santa map 81

- Client AS3 v105 đăng ký nhận thông báo đợt. Trình xử lý đọc số đợt hiện tại và tổng số đợt, cập nhật trạng thái trận, sau đó lấy kịch bản của đợt hiện tại từ dữ liệu map và chạy kịch bản. Điểm đối chiếu nằm trong extracted_as3_v105/scripts/sixcube/battle/common/control/BattleManager.as dòng 123 và 706–715 và protocol/SceneMessage/NotifyAINpcWave.as dòng 12–25. Đoạn này xác nhận chiều thông báo từ máy chủ đến client.
- Hai bộ AS3 local đặt mã thông báo khác nhau. Bản v105 dùng 1621, bộ tách TankLib ở bb_light_server dùng 1587. Điểm đối chiếu là protocol/MessageType.as dòng 868 và 1260 trong từng bộ tương ứng. Không dùng một mã chung để suy ra hành vi của cả hai client.
- Map 81 đã có trong kho bằng chứng và trùng từng byte với data81.map trong cache local. Bộ đọc tìm thấy 3 đợt có kịch bản, 9 bản ghi tạo NPC và 20 đường đi. Bảng AINpcArms ghi tên script suicide01_ai cho các mẫu Santa, chưa tìm thấy phần thực thi script. Các bản ghi cho biết đợt và mốc sinh, còn cách máy chủ tính mốc bắt đầu chưa xác minh. [Phần dữ liệu và lịch thử của bản q](ARENA_EVENTS_Q.md)
- Bản thử hiện dùng mốc 0, 120 và 180 giây, trận 240 giây và quà bay 1.000 ms. Kiểm thử bản hiện tại có thể quan sát Santa 5 điểm ở 0:50 và 1:40, 10 điểm ở 2:40 và 20 điểm ở 3:30. Một bản ghi nguồn mốc 160 của đợt 1 không chạy theo lịch thử vì lúc đó đã vào đợt 2. Các mốc thử không xác minh điều kiện chuyển đợt hay cách chọn hướng ném quà gốc.

Lượt này cập nhật trang kiểm thử và báo cáo nguồn. Các dữ liệu đã xác minh không đủ căn cứ để đổi map đang chơi, lịch chuyển đợt hoặc AI trong trận.

## Đọc sâu các gói UnityFS và SWF

### UnityFS

Đã nhận dạng bốn nội dung UnityFS khác nhau trong các bản WebGL local. Qua đối chiếu hash, 10 tệp vật lý gồm cả các bản sao và một gói UnityWebData bọc gzip. Gói gzip giải nén trùng từng byte với bản UnityWebData đọc trực tiếp. Kiểm tra bảng mục, giới hạn kích thước từng khối và số byte ở cuối mỗi gói. Cả 7.695 khối dữ liệu chuẩn đã đọc được, tổng cộng 1.008.273.324 byte sau giải nén.

| Gói đại diện | Tiền tố SHA-256 của thành viên UnityFS | Khối đọc được | Byte sau giải nén |
| --- | --- | ---: | ---: |
| bangbang_io_vn_build/Build.data | eeace30a13ff941a | 2.045 | 267.976.184 |
| bangbang_legacy_assets/data.unity3d | b2184f6662f657d3 | 2.045 | 267.951.048 |
| bangbang_webgl_live_2026-06/data.unity3d | 31dd9a58405166df | 2.045 | 267.976.152 |
| unity_tankalliance/tankalliance.data | 169f470a4f472d8f | 1.560 | 204.369.940 |

Ba gói đầu dùng Unity 6000.1.10f1. Gói cuối là bản Tanks 0.1 dùng Unity 2019.2.11f1 theo manifest của chính ứng dụng. Trong các khối đã đọc không thấy tên và tên lưu của data130.map, data130.xml, đầu tệp bản đồ Bang Bang đã biết cho ID 130 hoặc 81, hay dấu hiệu định danh phần thực thi AI Santa. Phép kiểm tra đối chiếu chuỗi và đầu tệp trong dữ liệu giải nén. Các đối tượng Unity tuần tự hóa bằng định danh số chưa được diễn giải đầy đủ, và WebGL client chỉ cung cấp phần dữ liệu phía client.

### SWF

- Đọc được 14.964/15.312 tệp ở lớp ngoài, khoảng 2,37 GB sau giải nén. Đợt này đọc thêm 79 tệp so với lượt trước. Bảng tag đọc được đến cuối ở 14.962 tệp. Trong 119 tag dữ liệu nhị phân đọc được, có 40 mục chứa SWF lồng chuẩn FWS/CWS và đã mở để kiểm tra. 79 mục nhị phân còn lại chưa nhận dạng được dạng dữ liệu.
- Hai SWF TankLeague v100 và v105 chứa tên NotifyAINpcWave, onNotifyAiNpcWave và WaveStartScript. Bảy tệp có tên lớp NotifyAINpcWave ở lớp ngoài thuộc hai nhóm trùng byte. Các SWF đó đưa thêm bằng chứng về giao thức đợt ở phía client. Chưa thấy tên script suicide01_ai, tên tài nguyên map 130 hoặc đầu tệp bản đồ có ID 130 trong phạm vi đã đọc.
- Còn 348 tệp lớp ngoài chưa đọc được nội dung. Trong số đó có 234 tệp chưa nhận dạng định dạng, 80 tệp lỗi hoặc thiếu dữ liệu zlib, 31 tệp vượt giới hạn 256 MiB hoặc có độ dài khai báo không hợp lệ, và 3 tệp có metadata ZWS ngoài phạm vi bộ đọc. Kết quả không kết luận về nội dung các mục chưa đọc.

### Đối chiếu lệnh trong đợt Santa

Đợt 2 của map 81 chứa bốn lệnh loại 5, cho các điểm sinh 10, 14, 17 và 20, rồi đến một lệnh loại 6 mở lời thoại 3104. Hai bộ AS3 xử lý loại 6 trong client. Cả hai xếp loại 5, START_BIRTH và WAVE_AI_DEAD vào các nhánh không có thao tác trong trình xử lý kịch bản client. Có thể xác nhận thao tác hiển thị lời thoại phía client. Chưa thể suy ra máy chủ gốc giữ hay xóa NPC đang sống khi khóa điểm, hoặc điều kiện máy chủ chuyển đợt. [Bản ghi đợt trong dữ liệu thử](../server/arena_event_maps.json) · [Bộ xử lý thử hiện tại](../server/santa_rules.py#L36-L61)

Điểm đối chiếu local nằm ở extracted_as3_v105/scripts/tool/ScriptTool.as dòng 72–86 và bb_light_server/_decomp_tanklib/scripts/control/script/ScriptTool.as dòng 73–94. Website công bố riêng kết quả này trong hướng dẫn kiểm thử.
