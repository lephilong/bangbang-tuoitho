# Đối chiếu tài liệu Bóng lửa và Santa

Bản `bb-arena-20261219q` đã có trên máy chủ. [Hướng dẫn kiểm thử trên website](https://bangbang.goltong.io.vn/html5/arena-test.html)

- Bài ra mắt Bóng lửa năm 2016 mô tả hai đội dùng bóng đẩy đối thủ vào dung nham và có đạo cụ tăng cường. Bài viết chỉ mô tả cách chơi. [Bài giới thiệu Bóng lửa](https://kknews.cc/zh-tw/game/e99zlby.html)
- Thông báo vận hành bản Trung Quốc ngày 14/07/2017 công bố điều chỉnh lịch Bóng lửa và Giải đấu vui vẻ. Mốc trong bài thuộc phiên bản đó. Trang thử nghiệm lấy giờ Việt Nam từ bảng cấu hình của dự án. [Thông báo ngày 14/07/2017](https://bbs.360.cn/thread-15085155-1-1.html)
- Bài về Santa ngày 23/12/2017 mô tả kỹ năng của tank người chơi điều khiển. Điều kiện chuyển đợt và hành vi của NPC trong trận Giáng sinh vẫn cần tư liệu riêng. [Bài mô tả kỹ năng Santa](https://m.juxia.com/news/2017-12-23/260946.html)

Cả URL `data130.xml` và tên XML ánh xạ trên máy chủ gốc của website đều trả HTTP 200 với cùng SHA-256 `f2f0ee853da2f9b15293db8dc110b464a30451539920820c4a0b12b5c791d48c`. Hai tệp vắng mặt trên máy chủ. Nội dung trả về khớp từng byte với XML rỗng dùng cho trường hợp thiếu tệp. [Mã xử lý của ứng dụng](../server/app.py#L422-L430)

Chưa xác minh được hình học map130, vùng va chạm, điểm sinh, điều kiện chuyển đợt, mốc tính thời gian sinh NPC và thuật toán ném quà của Santa. Website công bố các mốc 0, 120 và 180 giây là lịch của bản thử. Bóng lửa trên bản `q` được kiểm thử trên map34. [Bằng chứng triển khai bản q](ARENA_Q_LIVE_AND_SOURCE_S.md)
