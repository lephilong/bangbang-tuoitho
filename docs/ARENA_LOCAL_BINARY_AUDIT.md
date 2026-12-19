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

## Đối chiếu các SWF lỗi và xuất xứ mã máy chủ

### 348 mục SWF còn sót

| Kết quả kiểm tra lại | Số mục |
| --- | ---: |
| Đầu tệp chưa nhận dạng được dưới dạng SWF hoặc zlib thông thường | 234 |
| Chữ ký SWF đi kèm phiên bản khai báo không hợp lệ | 38 |
| Luồng zlib lỗi và chưa đọc được phần dữ liệu ổn định | 70 |
| Đọc được phần dữ liệu trước chỗ bị cắt | 5 |
| Độ dài khai báo ngoài phạm vi bộ đọc | 1 |

- 70 mục lỗi zlib thu về 35 cặp trùng từng byte giữa hai thư mục cache. Trong 25 mục có tên dạng lát cắt MiniClient, 17 mục có offset cộng kích thước đúng bằng kích thước bộ cài. Đây là dấu hiệu chúng là phần đuôi của tệp chứa, chưa phải 17 gói SWF độc lập đã xác minh.
- Bốn trong năm bản bị cắt là bản sao cùng một hiệu ứng giao diện đấu trường, halperEffect.swf. Mục còn lại là first_charge_tank_effect.swf. Có một bản cùng tên đọc được toàn bộ tại official_rez/zh_CN/swf/ui/first_charge_tank_effect.swf. Kích thước khai báo và nội dung khác bản bị cắt. Các phần dữ liệu đã đọc và bản cùng tên không có đầu tệp map 130 hay dấu hiệu script Santa.

### Xuất xứ mã máy chủ

- Kho local bb_light_server tự mô tả là máy chủ dựng lại. bb_light.py còn ghi rõ phần PvE dùng trong thử nghiệm là mô phỏng. Trong tệp chạy máy chủ này chưa tìm thấy tên script suicide01_ai, lệnh wave, mã map 130 hay phần xử lý mẫu NPC Santa đang tìm. Ba bản bb_server, server và mock_server phục vụ tài nguyên, tài khoản hoặc mô phỏng điều phối kết nối.
- Bản BangBang_Offline có 237 tệp Python dưới server. Cả 237 đường dẫn có tệp tương ứng trong dự án hiện tại, trong đó 201 blob trùng byte. Cây nguồn công khai đã kiểm chưa có ba tệp arena_events.py, fireball_rules.py và santa_rules.py của bản thử hiện tại. [Revision BangBang_Offline đã đối chiếu](https://github.com/VuongGiaKayn98/BangBang_Offline/tree/c1cf0f2bec9a35ee16066c47800703027d9b80e2/server)
- BangBang Classic tự mô tả là dự án tái hiện. Ở phiên bản đã đọc, lệnh chuyển đợt trong battle_engine.js giới hạn ở chế độ kill_ai của PvE. Nhánh Happy gửi dữ liệu điểm. Quy tắc PvE này chưa xác minh điều kiện chuyển đợt của Santa trên map 81. [README dự án](https://github.com/JunnDung/BangBang-Classic/blob/7e67a137324fcd280fa5cc2f70f38fdee85d472c/README.md) · [Nhánh gửi dữ liệu](https://github.com/JunnDung/BangBang-Classic/blob/7e67a137324fcd280fa5cc2f70f38fdee85d472c/server/battle_engine.js#L2646-L2662) · [Bộ xử lý đợt PvE](https://github.com/JunnDung/BangBang-Classic/blob/7e67a137324fcd280fa5cc2f70f38fdee85d472c/server/battle_engine.js#L6711-L6722)
- Cây công khai tkt-ce ở revision đã kiểm có 15 tệp, chưa có thư mục mã máy chủ hoặc dữ liệu map tương ứng. Trang chính thức của Sixcube xác nhận nhà phát triển của 坦克堂 và giới thiệu game. Trang này chưa cung cấp phần mã máy chủ cần đối chiếu. [Cây tệp tkt-ce](https://github.com/Flurando/tkt-ce/tree/d19818b67dc5f843ae415878081d5e2da242d3a3) · [Trang sản phẩm Sixcube](https://www.sixcube.cn/index.php?act=tkt&mod=games)

Chưa có bản hình học map 130, điều kiện chuyển đợt của máy chủ gốc hoặc phần thực thi AI ném quà Santa trong các nguồn đã kiểm. Các mốc Santa và map 34 trên trang kiểm thử vẫn là cấu hình của bản đang chạy.

## Đối chiếu kho lưu trữ cũ

### Bản lưu đã mở và đọc được

Wayback giữ ba bản của tankLoader.html trên rez.vn.tanktang.com vào ngày 09/10, 10/11 và 11/11/2016. Đã đọc phần nội dung của cả ba bản, cùng 7.594 byte và SHA-256 bắt đầu bằng 73dc8dddf3ad60e5. Trang nhúng TankLoader.swf. Bản lưu ThreeDContext.html ngày 09/10/2016 nhúng ThreeDContext.swf. Hai trang xác nhận đây là bộ khởi chạy Flash. Chúng chưa cung cấp bản đồ hay luật vận hành trận. [Bản lưu TankLoader ngày 11/11/2016](https://web.archive.org/web/20161111185734id_/http://rez.vn.tanktang.com/tankLoader.html) · [Bản lưu ThreeDContext ngày 09/10/2016](https://web.archive.org/web/20161009120716id_/http://rez.vn.tanktang.com/ThreeDContext.html)

### Tra trực tiếp tên tài nguyên

Đã tra data130.map, data130.xml và hai tên lưu từ manifest, dùng các đường dẫn có và không có thư mục rez khi có căn cứ. Các host lịch sử được thử gồm Tanktang Việt Nam, Tanktang YYTY, 4399, KUL apk105 và CGame VNMB. Giữ riêng phản hồi tra cứu rỗng và lỗi truy cập.

| Chỉ mục | Phạm vi và kết quả |
| --- | --- |
| Wayback CDX | 16/32 truy vấn URL đích phản hồi thành công và chưa trả bản lưu map 130. 16 truy vấn còn lại không trả kết quả đọc được. Năm URL map 81 dùng làm đối chứng cũng không có bản lưu trong chỉ mục này. |
| Wayback Availability | 10 truy vấn chính xác phản hồi thành công và chưa thấy bản lưu map 130. Các truy vấn bổ sung cho URL còn lỗi ở CDX trả 503 hoặc hết thời gian. |
| Arquivo.pt | 20 tra cứu lịch sử URL và 5 truy vấn tiền tố thư mục map trong chỉ mục CDX trả danh sách rỗng. Chỉ mục CDX trả ba bản ghi đối chứng cho chuyên mục 4399. Tìm toàn văn theo suicide01_ai không có mục khớp. |
| Common Crawl | 12 truy vấn URL đích ở ba đợt lập chỉ mục 2017-51, 2019-51 và 2021-49 đều hết thời gian, kể cả truy vấn đối chứng riêng. Phạm vi này chưa được xác minh. |
| Danh mục Internet Archive | Sáu truy vấn giới hạn theo tên trò chơi, tên gói và bộ sưu tập Flash chưa trả mục khớp. |

Các truy vấn bổ sung có tính tới hậu tố phiên bản trên URL và các tệp được trang khởi chạy dẫn tới chưa trả được nội dung có thể đối chiếu. Các dịch vụ công bố cách phân biệt kết quả rỗng với lỗi truy cập trong tài liệu chỉ mục. [Tài liệu Arquivo.pt](https://arquivo.pt/api) · [Chỉ mục Common Crawl](https://index.commoncrawl.org/)

### Tài liệu về cơ chế trận

Danh mục lưu trữ 4399 và bài giới thiệu cùng thời ghi nhận tên các chế độ và cách chơi Bóng lửa. Bài Santa tháng 12/2017 mô tả chiếc tank do người chơi điều khiển. Chưa có tài liệu đọc được về điều kiện chuyển đợt hoặc cách NPC Santa chọn điểm ném quà trên map 81. Chưa có bản lưu xác minh được hình học map 130. Bản game đang dùng các mốc Santa và map 34 được ghi trên trang kiểm thử. [Giới thiệu Bóng lửa năm 2016](https://kknews.cc/zh-tw/game/e99zlby.html) · [Bài kỹ năng tank Santa năm 2017](https://m.juxia.com/news/2017-12-23/260946.html)

## Lần theo TankLoader đến manifest tài nguyên

- Bản lưu Tanktang ngày 11/11/2016 gọi TankLoader.swf trên cùng host. Tham số v được ghép từ giá trị phiên bản trong trang, không phải một số phiên bản cố định trong đường dẫn nhúng. [Bản lưu trang khởi chạy đã đọc](https://web.archive.org/web/20161111185734id_/http://rez.vn.tanktang.com/tankLoader.html)
- Sáu tệp TankLoader local thuộc bốn nhóm khác nhau theo SHA-256. Cả bốn đọc được dưới dạng SWF nén chuẩn và đều có các tên loaderConfig.cub, fileList.xml, resConfig.cub và TankLib.dat. Đối chiếu với ConfigInitializer.as dòng 70–84 và 293–297 xác nhận loader đọc loaderConfig.cub khi chưa có libVersion, rồi dùng phiên bản đó để tải manifest ở thư mục rez. TankLoader.as dòng 924–938 cho thấy tên manifest và cấu hình tài nguyên có thể được truyền vào từ trang chạy.
- Bản loaderConfig local thu từ WinINet có giá trị libVersion là 180302. Bản trong kho Netzone đặt một giá trị khác. Hai tệp này xác nhận cách client chọn phiên bản tài nguyên, chưa xác định giá trị của tham số v trong lần chạy web lưu năm 2016.

### Đường dẫn từ manifest

Trong năm bản XML/JSON đọc được, các mục map 130 khớp nhau về tên ánh xạ. Các bản bao gồm cả bản sao nguyên byte và một bản xuất JSON. Mỗi bảng có 13 mục thuộc map 130, gồm hai tệp bản đồ, bốn mục thiết lập stage và bầu trời, cùng bảy mục ảnh. Sáu tệp manifest đóng gói còn lại chưa đọc được như XML/JSON thông thường trong lượt này.

| Tên trong manifest | Tên tài nguyên được ánh xạ |
| --- | --- |
| data130.map | 9f52f89c383ac78421a247ed546787bc.map |
| data130.xml | ca18b6f5f2d88b3b4767da5a90be31d3.xml |
| stage130.aset | 25eddd1265ce13181a3763300ccc8a11.aset |
| stage130.set | aeeb84df9b531de1ef9da6785737ab26.set |
| stage130_sky.aset | a7f78d832f0f00108b4ed7f19ec349e6.aset |
| stage130_sky.set | 8a7dff1480f4aec0ca534094aee58059.set |

Đã kiểm 26 tên tệp trong cây tài nguyên trên ổ E, gồm tên thường và tên lưu của 13 mục map 130. Không có tệp trùng tên trong cây đã rà. Phép kiểm tra đối chứng tìm được data81.map dung lượng 32.562 byte và một tệp 0 byte mang tên ánh xạ của nó ở mirror. Đường dẫn xuất hiện trong manifest xác nhận định danh tài nguyên. Tệp map 81 dưới tên thường là bằng chứng riêng về nội dung có thể đọc được.

### Kết quả theo bản lưu

Wayback CDX và Arquivo.pt đều trả danh sách rỗng khi tra bốn đường dẫn TankLoader.swf, loaderConfig.cub, rez/fileList.xml và rez/resConfig.cub trên host Tanktang Việt Nam. Wayback Availability cũng trả danh sách rỗng cho 12 lượt tra bốn đường dẫn đó trên các host 4399, KUL apk105 và CGame VNMB. Các lượt tra cấu hình với hậu tố 180302 và tám lượt tra tên thường, tên ánh xạ của stage130.aset và stage130.set không có bản lưu. Kết quả này chưa khôi phục được nội dung map hoặc thiết lập địa hình.

Bốn nhóm SWF local có định danh thông báo đợt, nhưng chưa tìm thấy tên script suicide01_ai trong các chuỗi đã đối chiếu. Năm manifest đọc được cũng chưa có mục tên script này. Với Santa, dữ liệu map 81 vẫn xác nhận các bản ghi sinh NPC và lệnh theo đợt. Điều kiện máy chủ đổi đợt và thuật toán ném quà chưa xác minh được.

## Đối chiếu theo nội dung trong cache và CDN

Hai tệp đối chứng có mã MD5 nội dung đúng bằng tên lưu trong manifest. Với `data80.map` là `4f8ca8541147b8e5bf649dee6f5e7f27`, với `data81.map` là `bda130551eed67a88ab181218c08724c`. Nhờ phép đối chứng này, có thể tìm bản sao nguyên byte dù cache đã đổi tên tệp.

Đã đọc 783 tệp thường và đối chiếu thêm 22 nội dung giải nén gzip/zlib trong 20 cây cache và mirror ở ổ E. Không nội dung nào khớp hai mã map 130 hay có header hợp lệ mang ID 130. Phép kiểm tìm lại được cả map 80 và 81 trong `bangbanglight_cache/named_full`. Giới hạn là 8 MiB mỗi tệp trong các nhóm map, XML, cache, dữ liệu và manifest đã chọn. Có 29 tệp rỗng, hai tệp DAT vượt giới hạn và một gói ZIP BangBang Origin Portable dung lượng 1 MiB thiếu thư mục trung tâm nên chưa kiểm được nội dung gói đó. Các mục chỉ tồn tại bên trong cấu trúc chưa đọc được vẫn chưa nằm trong phép đối chiếu theo nội dung.

Nhật ký `official_rez/_download_failures.log` dòng 10283–10284 ghi HTTP 404 cho hai tên lưu. Hai tên xuất hiện trong danh sách tải của `bb_server_mirror/_dl_urls.tsv` và vẫn có trong ba danh sách tệp thiếu của mirror. Các bản ghi này xác nhận đã từng thử tải bằng đúng tên manifest.

| Nguồn được thử bằng tên lưu | data130.map | data130.xml | Map 81 đối chứng |
| --- | --- | --- | --- |
| Tanktang Việt Nam | Hết thời gian | Hết thời gian | Hết thời gian |
| Tanktang YYTY, 4399, KUL apk105, CGame VNMB | Lỗi phân giải tên miền trên cả bốn host | Lỗi phân giải tên miền trên cả bốn host | Lỗi phân giải tên miền trên cả bốn host |
| Netzone và CF4VN | HTTP 404 trên cả hai host | HTTP 404 trên cả hai host | CF4VN trả 32.562 byte, khớp mã manifest. Netzone trả 404. |
| Website Bang Bang HTML5 | HTTP 404 | HTTP 200, 80 byte, XML mẫu `config/localDatas` | HTTP 404 tại đường dẫn tên lưu đã thử |

XML mẫu trên website có SHA-256 `f2f0ee853da2f9b15293db8dc110b464a30451539920820c4a0b12b5c791d48c`, trùng phản hồi mẫu đã ghi trong đợt rà trước. Map 81 trên CF4VN có SHA-256 `28908f9238728acd63feb4c95ff9c0c7e09b380e4d80ab53dd7ce46865a45485`, trùng bản đối chứng đã có. [Phản hồi map 81 làm đối chứng](https://cf4vn.bar/rez/zh_CN/map/bda130551eed67a88ab181218c08724c.map)

### Chuỗi định danh Santa và thông báo đổi đợt

Đã đối chiếu ba bảng `AINpcTemplate`, `AINpcArmsTemplate` và `SkillTemplate` giữa cache BangBangLight, mirror và bản Netzone. Mỗi bảng có hai bản khác nội dung toàn tệp. Ba bản ghi Santa được chọn trong mỗi bảng khớp các trường đã trích.

| NPC | Mẫu vũ khí | Kỹ năng | `iFireInterv` |
| --- | --- | --- | --- |
| 2421 | 6130107 | 1000068 | 1.000 ms |
| 2422 | 6130108 | 1000067 | 2.000 ms |
| 2424 | 6130110 | 1000070 | 3.000 ms |

Ba mẫu vũ khí đều khai báo `szAIScript=suicide01_ai`. Ba kỹ năng dùng `iBulletEffectId=316`, `iRange=120`, `iFlyRange=120` và `iLifeTime=1000`. Đây là tham số nguồn. Cách AI chọn điểm đáp, thời điểm ném lần đầu và thời gian bay thực tế vẫn chưa xác minh được.

Trong client v105, `MSG_NOTIFY_AINPC_WAVE` mang mã 1621. Nội dung thông báo có hai số nguyên `m_iWave` và `m_iWaveMax`. Khi nhận thông báo, client cập nhật đợt đang hiển thị và đọc nhóm lệnh `WaveStartScript` theo chỉ số đợt. Chưa tìm thấy điều kiện bên máy chủ phát thông báo này hoặc phần thực thi `suicide01_ai`. Lịch 0/120/180 giây trên trang kiểm thử là cấu hình của bản hiện tại.

## Hai tệp DAT và gói BangBang Origin Portable

Đã đọc trọn hai tệp DAT vượt giới hạn 8 MiB của đợt trước. Đã tìm tên thường, hai tên lưu trong manifest, dấu hiệu header map 130 và các định danh đổi đợt và AI bằng ASCII và UTF-16 trong nội dung đọc được.

| Tệp | Dung lượng | Kết quả xác định |
| --- | --- | --- |
| `bangbang_legacy_assets/Il2CppData/Metadata/global-metadata.dat` | 14.881.584 byte | Metadata Unity IL2CPP phiên bản 31. Đã đối chiếu bảng tên và chuỗi gốc, chưa thấy các định danh cần tìm hoặc header map 130. SHA-256 bắt đầu bằng `dd47bac845d68398`. |
| `BangBangGameClient_extracted/BangBangGameClient/BangBangGameClient/icudtl.dat` | 10.717.392 byte | Gói ICU Common Data, định dạng `CmnD`, có 2.226 mục trong bảng nội dung. Chưa thấy dấu hiệu map 130 hay mã Santa. SHA-256 bắt đầu bằng `f5170aa2b388d23b`. |

ICU lưu dữ liệu Unicode, ngôn ngữ và vùng. Hai tệp trên lần lượt thuộc metadata Unity và dữ liệu ICU của trình khởi chạy. [Tài liệu định dạng dữ liệu ICU](https://unicode-org.github.io/icu/userguide/icu_data/)

### Phần còn đọc được trong ZIP

- Bản `downloads/BangBang-Origin-Portable-1.0.1.0.zip` tại ổ E dài 1.048.576 byte. Đọc tuần tự các mục theo header ZIP và xác minh CRC của 14 tệp còn nguyên. Trong đó có một trang khởi chạy, một ảnh logo và 12 gói ngôn ngữ. Gói tiếp theo `locales/es.pak` thiếu 26.446 byte dữ liệu nén và tệp ZIP thiếu thư mục trung tâm.
- Trang khởi chạy trong ZIP trỏ tới MiniClient CMN với mã game 53. URL đó trả HTTP 410 khi kiểm tra trực tiếp. 14 tệp đọc được chưa có nội dung hoặc định danh về map 130, điều kiện chuyển đợt hay `suicide01_ai`.
- Bộ cài EXE tại ổ E dài 84.673.688 byte, có thông tin phiên bản 1.0.1.0 và tên sản phẩm CMN MiniClient. Đã kiểm tra tĩnh metadata và nội dung đọc trực tiếp. Chưa đọc được danh sách toàn bộ tệp cài từ bộ cài này. Bản MSI ở thư mục downloads cũng chỉ dài 1 MiB và không mở được như gói MSI hoàn chỉnh.

### Tìm bản ZIP đầy đủ

Đã đọc bản lưu teaser chính thức ngày 19/01/2023. Nút tải của teaser và trang Taimienphi cùng dẫn tới `bangbangorigin.cmn.vn/download`. Tên miền tải trực tiếp không phân giải được trong lượt kiểm tra. Wayback CDX và Arquivo.pt trả kết quả rỗng cho URL trang tải đã tra. Wayback phát lại đường dẫn HTTPS của trang tải trả 404, còn lượt HTTP trả 429. [Teaser CMN ngày 19/01/2023](https://web.archive.org/web/20230119185844id_/https://bangbangorigin.cmn.vn/teaser) · [Trang tải Taimienphi](https://taimienphi.vn/download-bangbang-origin-95831/cho-pc-phien-ban)

Danh mục Download.com.vn trỏ tới bộ cài EXE 1.0.1.0. Trong các bản sao local và chỉ mục đã kiểm chưa tìm được bản ZIP Portable đầy đủ. Hình học map 130, điều kiện chuyển đợt Santa và phần thực thi `suicide01_ai` vẫn chưa xác minh được. [Danh mục tải BangBang Origin 1.0.1.0](https://download.com.vn/download/bangbang-origin-168717)
