# M879 — thao tác sự kiện trước khi dữ liệu tải xong

## Lỗi đã tái hiện

`python -X utf8 tests/browser_m879_meta_loading.py` giữ phản hồi GET trạng thái
Meta rồi bấm đúng control đã được đăng ký trong panel. Trên M878 public, cả
năm ca tại1280×800 đều lỗi: Thể lệ VIP/Đặc quyền VIP đọc `vipRules`, Quy tắc
Lửa trại đọc `bonfire`, mở rương/điểm danh đọc `fixedPacks` khi `this.data`
chưa tồn tại. Kết quả lưu tại `m879/meta-loading-red/meta-loading.json`:
5 ca,0 đạt,5 page error,0 yêu cầu ghi.

Đây là lỗi lúc đang tải, không phải kết luận rằng các giá trị placeholder còn
sai sau tải. Lượt chờ dữ liệu thật riêng tại `m879/meta-ready/` đã mở bảy panel
ở ba kích thước; dữ liệu về, loading=false, không có page error hoặc control
kích thước0. Các ô cuộn/ellipsis được máy dò đánh dấu không tự động là lỗi.

## Sửa

`m832_meta.js` lưu trạng thái disabled ban đầu và khóa control phụ thuộc dữ
liệu ngay khi khởi tạo. Giữ nút Đóng, đối soát giao dịch đang chờ và Làm mới
Thần bí theo đường hiện có. Khi có dữ liệu, khôi phục trạng thái ban đầu
**trước** render để luật sở hữu quà, số dư và giới hạn của từng panel áp dụng
cuối cùng. Lỗi GET không mở khóa; lần tải thành công tiếp theo mới khôi phục.

Thêm guard ở callback Thể lệ, mở gói và dispatcher native; không đổi ảnh,
stylesheet, khung, tọa độ, luật thưởng, số dư, API mua/nhận hoặc nguồn Dark.
`aria-busy` chỉ thông báo trạng thái, không thêm thành phần hiển thị.

## Kiểm tra cục bộ

```
M879_LOCAL_UI=1 M879_EXPECT_PARITY=1 python tests/browser_m879_meta_loading.py
```

Đây là cách ghi biến theo shell POSIX; PowerShell dùng `$env:TEN='gia_tri'`.
Kết quả `m879/meta-loading-local-final/meta-loading.json`:16/16 ca đạt, gồm
5 control×3 kích thước1280×800/1024×768/800×600 và một ca503→tải lại. Nút Đóng
giữ enabled, không mở modal sớm, không có page error hay yêu cầu ghi. Sau tải,
Thể lệ mở được; nút mở quà điểm danh vẫn khóa nếu tài khoản chưa có gói quà.

Browser riêng, tài khoản QA riêng; chỉ GET trạng thái thật bị trì hoãn hoặc
thay một phản hồi lỗi. Không gọi mua, mở gói, nhận thưởng hay chỉnh tài khoản.
Kết quả public sau phát hành phải được ghi riêng trong báo cáo M879.
