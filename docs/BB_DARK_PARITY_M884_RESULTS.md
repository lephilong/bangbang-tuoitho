# M884: kết quả triển khai

Đã triển khai `bb-dark-native-commerce-m884-20261231`, runtime `ac0b5c1` lên website và GitHub.

- Tìm đúng **9/9 PNG khớp byte và SHA-256 descriptor nguồn**. Kết luận “khác
  revision” trước đây sai: bộ trích xuất bỏ byte căn lề nhưng không đọc bù byte
  cuối PNG. Đã sửa bộ đọc, thêm kiểm thử và thay đúng file nguồn không chỉnh ảnh.
- Cống hiến Guild dùng nguyên `CorpsDonateFrame`, các trường tiền/hạn mức,
  nút tăng giảm và lựa chọn tiền theo component nguồn.
- Cửa hàng thần bí dùng nguyên `StoreItemBuyAskFrame` + `PriceLabel.CASH`.
  Giữ quota một gói/ô/kỳ local và hiển thị đúng số vật phẩm mỗi gói.
- Ghim báo giá lúc mở, từ chối xác nhận khi kỳ/món/giá/số lượng/tồn kho đã đổi;
  giữ operation ID, biên nhận và xử lý lại giao dịch hiện có.

Kiểm thử: 376/376 JS; 287/287 Python trên Linux staging; Windows 286 đạt + 1
bỏ qua. Staging đã cống hiến thật 100 Bạc → 10 điểm và mua một gói 599 Xu →
5 vật phẩm, biên nhận đúng, chỉ một yêu cầu mua. Sáu ảnh hai hộp thoại đều đạt
ở 1280×800, 1024×768 và 800×600.

Website có 21 ảnh kiểm tra không lỗi trang/không tràn; 20
tệp origin/public, 89 tài nguyên phụ thuộc và 164 biến
thể URL/gzip đều khớp hash, health 200, không có lỗi server mới. Production không
mua/nhận thưởng/tiêu lượt thử. Bản sao lưu: `/srv/bb-html5/backups/before-team-m884-release-20261231052734Z`.

Chưa xác minh: mọi consumer hiện hành của UI Flash cũ; cấu hình giá, stock,
quota, pool/tỷ lệ và luật thưởng ẩn của Dark; các hộp phụ sự kiện còn dùng local;
Guild quà/mua lại/upkeep; các asset khác và map130/Santa đã ghi ở báo cáo trước.
Không tuyên bố toàn bộ game đã hoàn thiện hay mọi luật local giống backend Dark.

Chi tiết: [nguồn và giới hạn](M884_NATIVE_COMMERCE_SOURCE.md),
[9 bitmap đúng nguồn](M884_NINE_BITMAPS.json),
[bằng chứng triển khai](M884_RELEASE_EVIDENCE.json).
