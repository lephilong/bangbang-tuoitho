# Hoàn thiện theo Netzone — công việc đang thực hiện

Yêu cầu: tiếp tục toàn bộ phần còn thiếu, tự triển khai/kiểm thử/cập nhật; không yêu cầu xác nhận lại các công việc đã được giao.

Chuẩn: giao diện và hành vi quan sát trực tiếp tại Netzone; bảng dữ liệu/client công khai; giữ tài khoản/dữ liệu người chơi hiện có. Chạy trình duyệt headless riêng, không sử dụng phiên trình duyệt của người dùng. Chỉ phát hành phần đã có thao tác máy chủ và kiểm thử.

Điều chỉnh theo yêu cầu 17/12: ưu tiên source ActionScript/SWF Bang Bang gốc và dữ liệu cùng phiên bản cho cơ chế hiển thị/animation; Netzone là nguồn đối chiếu giao diện bổ sung. Các luật máy chủ được chuyển thể chưa có chứng cứ gốc phải ghi rõ, không gọi là giống hoàn toàn. M839 đã tái hiện và sửa đường bộ phát skin bị suspend nhưng không được resume, có phép thử ảnh chuyển động thực tế.

| Nhóm công việc | Trạng thái |
|---|---|
| Lửa trại, cửa hàng thần bí, điểm danh tháng | M832 đã phát hành; HTTP 376 file và màn hình đăng nhập công khai đã qua |
| VIP/đặc quyền, đổi vật phẩm | M832 đã phát hành; HTTP 376 file và màn hình đăng nhập công khai đã qua |
| Quà/túi/mở hộp và toàn bộ trứng tank | M832: đã có consumer cho 91 loại tank; kiểm tra template thật |
| Giftcode/nhiệm vụ/thư/bạn bè/menu vào sự kiện | M833/v1 đã phát hành và kiểm tra 54 file HTTP + đăng nhập. 156 nhiệm vụ và bạn bè/chặn hoạt động; M834 đã phát hành: giftcode qua thư, khung thư gốc và 23 mục hoạt động; 51 file HTTP + đăng nhập công khai đã qua |
| Guild/quân hàm/lãnh thổ và quyền nhiều tài khoản | M836 đã phát hành và kiểm tra 71 file công khai: khung Guild gốc, lối vào từ sảnh, thư đúng route; hai tài khoản mua thẻ/tạo hội/mời/nhận/cống hiến/quyền/chat/đấu Guild. M837 đã kiểm tra 5 trang quân hàm và sửa chuyển ngày UTC+7 |
| PvE/Boss/trợ thủ/nâng cấp và phần thưởng | M837: kiểm tra render 49 màn thường/44 khó, 4 tab trợ thủ, tăng cấp thật và panel Boss; bốn viewport, không lỗi JS/asset. Sửa quà vĩnh viễn cộng vào chồng có hạn. Kiểm tra giữ quà khi đầy túi, nhận lại và chống trùng/rollback |
| PvP/lobby/rematch/quan sát/tái kết nối | M835 đã phát hành: hai người chơi về cùng phòng mật khẩu/chờ kết quả/chơi trận hai. M838: reload giữa trận nối lại cùng scene, peer giữ trận; kiểm tra camera sau bị hạ/hồi sinh/kết quả/checkpoint mới |
| Tank/skin/kỹ năng/tài nguyên | M838: 91 tank +325 skin, 871 scene dependency đều hỗ trợ; cấu hình ngoại hình gốc staging/production giống nhau. Đối chiếu kỹ năng bằng trận trực tiếp ở bản tham khảo mới đang bị chặn bởi Cloudflare; chưa đánh dấu hoàn tất |
| Kiểm tra tổng thể, phát hành, HTTP/cache/đăng nhập | Thực hiện sau mỗi bản và cuối đợt |

Netzone hiện khóa nút mua/nạp VIP; phản ánh đúng trạng thái này. Không tạo thanh toán hoặc dữ liệu nạp giả. Xác suất hoặc luật máy chủ riêng không có trong client chỉ được ghi là chưa xác minh; không gắn nhãn “giống 100%” cho các phần đó.

17/12: Netzone chuyển sang bangbangdark.com; web đăng nhập được nhưng vào game yêu cầu xác minh Cloudflare thủ công. Các phần độc lập đã kiểm tra/phát hành, còn đối chiếu trực tiếp từng kỹ năng đang bị chặn. Không sử dụng phiên trình duyệt của người dùng hoặc tự vượt xác minh.

M840 — luật sự kiện: sửa lịch điểm danh theo khóa tháng/loại/ngày của SignInData và 401 dòng nguồn, phát/mở 10 hộp cố định, sửa enum tiền, bỏ Loa nhỏ thêm và trứng ngẫu nhiên ngoài bảng. Lửa trại lấy mốc 10/25/50/100 và điều kiện cấp/thời gian từ bảng dự án. Quà trưởng thành bổ sung EXP còn thiếu, đồng bộ lối nhận ở Nhiệm vụ và giữ biên nhận chung. Không gọi các luật vòng quay/thần bí/reset Lửa trại chuyển thể là luật máy chủ gốc. Chi tiết và giới hạn nguồn: M840_ORIGINAL_EVENT_RULES.md.

M840 đã phát hành website: `bb-original-events-20261217ac`; 133 Python / 179 JavaScript qua, 10 hộp và 12 tháng kiểm tra với template thật, EXP/CHAR_BASIC thật, bốn viewport và reload giữ số dư. Nút mở hộp ở đầu lịch được kiểm tra vị trí trong khung. Production hash/health và đăng nhập ẩn danh được kiểm tra; tài khoản người dùng không dùng cho QA.

M841 (`bb-event-rules-20261217ad`): rà RouletteData/RouletteTemplate/RouletteAwardModel, MysticalShopModel và entrypoint BangBang_Offline. Sửa quay dùng trọng số thật thay randbelow(12), bỏ tỷ lệ 1/12 cố định trên tooltip/thể lệ, retry tải shop mỗi 5 giây sau lỗi tại ranh giới kỳ. Giữ xác suất/giá/pool đang cấu hình vì thiếu khóa nguồn máy chủ khớp vé 3205528 và MysteriousStore. 135 Python/180 JS qua; QA staging mua hàng/quay thật, retry vé và phục hồi sau 503, 4 viewport. Đã phát hành và kiểm tra domain/hash/health/đăng nhập ẩn danh. Chi tiết M841_WHEEL_MYSTERY_RULES.md.

M842 (`bb-menu-tank-motion-20261217ae`): sửa ngưỡng kích thước làm rơi SWF gốc trong card phòng 100px; explicit/native-required được ưu tiên đúng nguồn, card phòng yêu cầu native khi có. Kiểm tra 413 external ID ở ảnh lớn (145 chuyển động, 268 nguồn tĩnh), 91 tank/344 mục skin-biến thể không thiếu portrait. 16 timeline bắt buộc đã qua ảnh chuyển động 100px trên staging và production; QA thật gara→kho skin ba lần→tank xuất chiến/sảnh→phòng PvP, suspend/visibility và giữ player qua cập nhật; 4 viewport. 182 JS qua. Phát hành nóng 4 file, hash/health/đăng nhập công khai qua. Các luật máy chủ/đối chiếu kỹ năng thiếu nguồn vẫn chưa hoàn tất, xem M842_MENU_TANK_MOTION.md.

M843 (`bb-skill-clock-20261217af`): đối chiếu lại ProcessManager/CMovieClipLite, sửa normal clock đang bù 2 frame sau render chậm thành tối đa 1 lượt đúng source. Hai regression qua BattleEffects đi đỏ→xanh (500 ms và 30 s); 184 JS qua. Trận hai QA staging đã render/bắn/phím E, đo stall 500 ms tick 41→42, 4 hiệu ứng phát; scores/chat/tín hiệu phe qua, không lỗi JS. Một số lượt QA bị chờ thao tác phòng trước khi vào trận, chưa khoanh vùng và không ghi là đã sửa. Phát hành nóng 2 file, kiểm tra hash/health/đăng nhập và module clock công khai. Các tổ hợp mask/filter/child và đối chiếu từng kỹ năng trên bản tham khảo còn chưa đầy đủ; M843_SKILL_EFFECT_CLOCK.md ghi rõ phạm vi.

M844 (`bb-skill-mask-20261217ag`): rà mask/filter/nested theo SWF/AutoCenterLoader gốc, sửa buff thường còn nhảy bù theo thời gian thực sau khựng. Ghim 21 source root không script và hai source child độc lập; sau 500 ms/30 s các mẫu đi `[0,1,1,2]`, giữ frame cuối và chu kỳ child 16 thay vì root 10. Năm regression đỏ→xanh; tổng 192 JS qua. So 95 khung của năm SWF bằng Ruffle offline/atlas: 93 đạt ngưỡng, hai khung mask buff_fx 2/3 còn khác mép nhỏ, ghi chưa xác minh và giữ atlas gốc. Body/cannon phức tạp và toàn bộ kỹ năng bản tham khảo chưa được chứng minh khớp hoàn toàn. Staging/public headless kiểm tra khởi động và pipeline phát năm buff với atlas thật, không JS error; đây là replay timestamp mô phỏng, không phải cast ở server tham khảo. Phát hành nóng ba file, hash/gzip/import map/build/health qua, không restart game, không dùng tài khoản người dùng, staging đã dừng. Chi tiết M844_MASK_FILTER_NESTED_TIMELINES.md và docs/evidence/M844_*.json.
