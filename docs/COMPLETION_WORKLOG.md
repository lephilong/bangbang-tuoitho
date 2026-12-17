# Hoàn thiện theo Netzone — công việc đang thực hiện

Yêu cầu: tiếp tục toàn bộ phần còn thiếu, tự triển khai/kiểm thử/cập nhật; không yêu cầu xác nhận lại các công việc đã được giao.

Chuẩn: giao diện và hành vi quan sát trực tiếp tại Netzone; bảng dữ liệu/client công khai; giữ tài khoản/dữ liệu người chơi hiện có. Chạy trình duyệt headless riêng, không sử dụng phiên trình duyệt của người dùng. Chỉ phát hành phần đã có thao tác máy chủ và kiểm thử.

| Nhóm công việc | Trạng thái |
|---|---|
| Lửa trại, cửa hàng thần bí, điểm danh tháng | M832 đã phát hành; HTTP 376 file và màn hình đăng nhập công khai đã qua |
| VIP/đặc quyền, đổi vật phẩm | M832 đã phát hành; HTTP 376 file và màn hình đăng nhập công khai đã qua |
| Quà/túi/mở hộp và toàn bộ trứng tank | M832: đã có consumer cho 91 loại tank; kiểm tra template thật |
| Giftcode/nhiệm vụ/thư/bạn bè/menu vào sự kiện | M833/v1 đã phát hành và kiểm tra 54 file HTTP + đăng nhập. 156 nhiệm vụ và bạn bè/chặn hoạt động; M834 đã phát hành: giftcode qua thư, khung thư gốc và 23 mục hoạt động; 51 file HTTP + đăng nhập công khai đã qua |
| Guild/quân hàm/lãnh thổ và quyền nhiều tài khoản | M836 đã phát hành và kiểm tra 71 file công khai: khung Guild gốc, lối vào từ sảnh, thư đúng route; hai tài khoản mua thẻ/tạo hội/mời/nhận/cống hiến/quyền/chat/đấu Guild. M837 đã kiểm tra 5 trang quân hàm và sửa chuyển ngày UTC+7 |
| PvE/Boss/trợ thủ/nâng cấp và phần thưởng | M837: kiểm tra render 49 màn thường/44 khó, 4 tab trợ thủ, tăng cấp thật và panel Boss; bốn viewport, không lỗi JS/asset. Sửa quà vĩnh viễn cộng vào chồng có hạn. Kiểm tra giữ quà khi đầy túi, nhận lại và chống trùng/rollback |
| PvP/lobby/rematch/quan sát/tái kết nối | M835 đã kiểm tra hai người chơi thật: về cùng phòng có mật khẩu, chờ người còn xem kết quả, chơi trận thứ hai; 120 Python/166 JS. Tiếp tục kiểm tra quan sát và tái kết nối |
| Tank/skin/kỹ năng/tài nguyên | Chờ kiểm tra toàn catalog và các khác biệt có bằng chứng |
| Kiểm tra tổng thể, phát hành, HTTP/cache/đăng nhập | Thực hiện sau mỗi bản và cuối đợt |

Netzone hiện khóa nút mua/nạp VIP; phản ánh đúng trạng thái này. Không tạo thanh toán hoặc dữ liệu nạp giả. Xác suất hoặc luật máy chủ riêng không có trong client chỉ được ghi là chưa xác minh; không gắn nhãn “giống 100%” cho các phần đó.
