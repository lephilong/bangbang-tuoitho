# M880 — phần đã kiểm chứng và phần còn khác Dark

Mốc nền là M879 (`15bc89a`). Kết quả phát hành M880 được ghi riêng trong
`BB_DARK_PARITY_M880_RESULTS.md`; tài liệu này mô tả phạm vi bằng chứng,
không phải tuyên bố đã khôi phục toàn bộ máy chủ Bang Bang Dark.

## Giao diện có nguồn dùng trong M880

- Trung tâm sự kiện dùng lại `ActivityCenterFrame` và
  `ActivityCenterItemFrame`, danh sách, nút đi, phần mô tả/phần thưởng và
  thanh cuộn gốc. Không giữ panel thẻ/filter tự dựng trước M880.
- Hộp tìm phòng dùng `FindRoomFrame`. Descriptor và ảnh được đối chiếu
  với nguồn đã lưu; ảnh chữ tìm được trong `E:\WEMAKE\BangBang\official_rez`
  chỉ được nhận khi khớp hash. Xem `M880_ACTIVE_DARK_UI_GAPS.md`.
- Hộp sửa mật khẩu hiện hành được giữ lại: glyph xóa mật khẩu của descriptor
  Dark đòi SHA `4d1601d588ee1b4399524bf23b89fb442159cd87a5eb1b381d59a40ad8048548`.
  Quét 28.167 PNG cục bộ chưa tìm được bản khớp. Các ảnh cùng tên có SHA khác
  không được dùng thay và không được gọi là UI Dark đã hoàn tất.

## Chức năng và giới hạn đối chiếu

| Phần | Bằng chứng hiện có | Phần chưa xác minh hoặc dùng adapter riêng |
|---|---|---|
| PvP/phòng | M880 sửa lỗi GATE bị ngắt khi tải sảnh có phòng PvP bằng test dùng serializer thật. Hàng phòng nhận `password_required` mở khung gốc; vào phòng/đổi/xóa mật khẩu được thử thật trên staging. Các đường chọn tank, tải trận, kết quả/reconnect giữ bộ kiểm tra hiện hành. | Chưa đối chiếu mới đủ 10 người thật với Dark; không suy ra luật ghép trận, ping hoặc toàn bộ settlement của server Dark từ client. Native RoomInfo không được tự thêm trường password/lock khi chưa có nguồn. |
| PvE tổ đội | Hai tài khoản staging riêng đã tạo phòng khóa, mời, kiểm tra mật khẩu sai/cũ/mới, xóa khóa, sẵn sàng, chọn/xác nhận tank, vào scene và rời về sảnh. | Đây là chế độ local `team_pve` map201, không phải bằng chứng đã khôi phục luật server Dark. Lượt này không chơi thắng và nhận thưởng production; settlement/rollback/retry có kiểm tra SQLite cô lập từ các mốc trước. |
| Danh sách phòng PvE | Source Dark có StationFrame/list phòng type4. | API hiện tại chỉ trả phòng của mình/online/invites/queue; native hall không công khai danh sách team_pve type3. Chưa có hợp đồng list/join/watch tương ứng. Không dựng danh sách giả hoặc đổi luật solo để gọi là đã ghép xong. |
| Guild/Team | Các luồng tạo, mời/nhận, quyền, cống hiến, kỹ năng, chat và Guild War hiện có source/test trong repo. | M880 không mở thêm mua lại/quà Guild khi chưa có hợp đồng nguồn; không xác nhận mọi giới hạn/thưởng trùng server Dark. |
| Shop | Giữ các frame mua hàng gốc và giao dịch prepare/xác nhận/apply có biên nhận, idempotency và kiểm tra phiên. | Không mua hàng thật trên production để thử. Hộp xác nhận Mystery Shop là adapter bảo vệ giao dịch hiện có; active Dark client gọi mua trực tiếp. |
| Sự kiện | Giữ 23 đường điều hướng local đang có; UI chuyển sang frame gốc. | Active Dark client đã lưu chỉ chứng minh ba đường trực tiếp: rank39, mystery309, bonfire990040. Hai mươi đường local còn lại không được gọi là tương đương source Dark. Lịch/kỳ/thưởng/tỷ lệ chưa có source server vẫn phải ghi cấu hình riêng. |
| VIP/xếp hạng/hiệu ứng | Các sửa theo đúng chủ tài khoản, huy hiệu/level/rank và runtime hiệu ứng từ các mốc trước được giữ. | Chưa xác minh toàn bộ nạp/mua/gia hạn VIP; còn thiếu ba icon nhỏ, SVIP6 lớn và PNG strip Kim Cương. Diamond Flash gốc hiện có không được gọi là đã tìm được PNG strip. |

## Các khoảng trống nguồn vẫn giữ nguyên

Map130, điều kiện chuyển đợt/AI ném quà Santa, luật server bị ẩn, pool/tỷ lệ
thưởng chưa được chứng minh và những tổ hợp hiệu ứng chưa có phép so gốc không
được hoàn thiện bằng cách đoán. Rà archive không được chặn các việc UI/chức năng
đã có đủ nguồn. Chỉ mục callsite toàn nhóm tính năng ở
`M879_DARK_CLIENT_RULES_INDEX.md`; các sai khác cụ thể M880 ở
`M880_ACTIVE_DARK_UI_GAPS.md`.

Lỗi staging “phiên game đã thay đổi” ở bước mời ban đầu do harness đợi
`phase=ready` nhưng chưa đợi đăng ký room support. Sau `ensureRoomSupport()` và
`multiplayer.received`, luồng hai tài khoản đi qua được; không thay hoặc hạ guard
account/generation để làm test đạt.
