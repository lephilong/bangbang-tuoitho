# Yêu cầu giao diện: dùng bộ gốc Bang Bang Dark

Yêu cầu mới của người dùng ngày 29/12/2026: giao riêng một agent lấy tài nguyên và
bộ giao diện Bang Bang Dark để tích hợp; không tự tạo hoặc thiết kế lại giao diện.
Yêu cầu này thay thế hướng chỉnh giao diện bằng các thành phần tự dựng trước đó.

## Phân công

- Worker C phụ trách duy nhất phần giao diện: thu thập tài nguyên UI công khai và
  bản gốc đã lưu, đối chiếu component/layout/stylesheet rồi tích hợp.
- Worker A và B làm logic trận, giao thức, trạng thái và dữ liệu. Nếu cần đổi phần
  trình bày, ghi yêu cầu để C xử lý bằng thành phần gốc.
- Leader kiểm tra nguồn, bản tích hợp, hành vi và hình ảnh trước khi phát hành.

## Điều kiện nhận bản sửa UI

1. Có nguồn rõ ràng cho asset, descriptor/bố cục, component hoặc đoạn stylesheet:
   URL/tệp gốc, thời điểm, hash, component sử dụng và đường dẫn đích.
2. Giữ hình ảnh, màu, chữ, khung, tọa độ và thứ tự điều khiển của bản gốc. Dùng
   phép co giãn theo stage gốc; không đổi thành các thẻ hoặc bố cục tự thiết kế.
3. Mã chuyển đổi dữ liệu/API và binding sự kiện được phép viết để nối UI gốc với
   máy chủ hiện có. Mã này không được tự thêm thành phần nhìn thấy ngoài bản gốc.
4. Có ảnh đối chiếu và kiểm tra thao tác thật ở 1280×800, 1024×768, 800×600.
   Phép thử công thức kích thước hoặc hằng số riêng lẻ không thay cho ảnh/render.
5. Thiếu asset hoặc luật thì ghi đúng phần thiếu. Không vẽ hay bịa thành phần thay
   thế, không tuyên bố tương đương hoàn toàn khi chưa đủ bằng chứng.
6. Tài nguyên UI chỉ được tải từ nguồn công khai có thể truy cập hoặc bản gốc đã
   có trên máy. Không thu thập âm thanh/nhạc, không vượt qua bảo vệ truy cập.

## Phạm vi chuyển tiếp

Menu Tiện ích thêm ở M870 là thành phần tùy biến của dự án, không phải thành phần
gốc trong ảnh Dark. Nó được đưa vào danh sách cần thay bằng đường thao tác gốc,
đồng thời kiểm tra các chức năng liên quan còn truy cập được qua UI gốc. Đây không
phải mẫu để nhân rộng sang các panel khác.

Pilot M871 là Shop. Các panel tiếp theo sử dụng cùng tiêu chí nguồn và nghiệm thu.
