# M877 — tên hạng trong hồ sơ và dò bytes ảnh gốc

Build đã triển khai `bb-dark-profile-m877-20261230`, nền live/Git M876 `4dabb96`.
Runtime chốt tại `5b83262`.

## Sửa màn hồ sơ theo handler Dark đang chạy trong bản lưu

Đối chiếu `qw` trong client Dark đã lưu, SHA-256
`920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`,
offset ký tự đã decode 1081175 / byte UTF-8 1081235.

Trước sửa, mục chiến tích hiện mã hạng như `18`, `2`, `999999`; trạng thái0
hiện chuỗi native “Không Huy Chương”. Nó thiếu dòng tên hạng phía trên.
Source Dark giải ID18 thành “Thách Đấu”; mọi ID còn lại tra catalog section,
rồi hàng `PvpSectionTemplate_table.xml` có `nSectionMode=1` và `nSectonId`
khớp, sau cùng dùng “Chưa xếp hạng”. Cùng tên đã giải được hiển thị ở hai vị trí:
heading gốc x86/y0, 160×22, chữ14px căn trái; ô section giữ x51/y21.

`m84_profile.js` đã nối đúng hai nhãn. Không thêm hình vẽ hoặc bố cục mới;
không đổi Elo, mùa, luật thưởng, quyền sở hữu hay dữ liệu hồ sơ. Xem
[bằng chứng UI](DARK_PROFILE_SECTION_M877.md) và
[QA trước/sau](QA_M877_PROFILE_SECTION.md).

## Tìm năm tài nguyên còn thiếu

Đã kiểm chứng FileList dùng tên content-MD5 với đối chứng VIP1 gốc: tên vật lý,
MD5 bytes và ảnh decode hợp lệ khớp nhau; hash của chuỗi đường dẫn lại khác.
Từ đó rà nội dung 28.632 PNG trong bốn thư viện gốc/cache đã nêu rõ, gồm cả
ảnh đã đổi tên. Chưa có bytes khớp ba MD5 icon hoặc SHA-256 strip Kim Cương.

Tìm được thêm ánh xạ chính xác SVIP6 lớn:
`zh_CN/gui_summer/controls/vip/super/SVIP6.png` →
`54623d45eb4d2481115fb10b230facfe.png`. Không có file tên đó hoặc PNG cùng MD5
trong các thư viện đã rà. Namespace `/rez` của dự án trả đúng bytes đối chứng
VIP1 nhưng target404; đối chứng từ bản43 không trùng nguồn nên dừng probe host
đó. Xem [phạm vi, hash và kết quả tìm](M877_FILELIST_HASH_AND_ASSET_CHECK.md).

Các phần vẫn thiếu/chưa xác minh:

- Icon nhỏ Trăng Sáng2900009, Bài Ca Noel2900012, Chúc Mừng Năm Mới2900013.
- Ảnh lớn SVIP6 và PNG strip Kim Cương Dark đúng hash.
- M876 tiếp tục phát SWF Kim Cương gốc cho hàng đang chọn; đó là timeline nguồn,
  không phải ảnh strip Dark đã khôi phục hoặc bằng chứng pixel parity.
- Không có index Dark mới công khai đủ để đối chiếu mọi tài nguyên hiện tại;
  không thử lại đăng nhập bị từ chối, không dùng ảnh khác thay thế.
- Các UI/luật chưa có bằng chứng ở M872–M876, gồm hộp mở/đối soát riêng của API
  local và toàn bộ gameplay/sự kiện, vẫn chưa được xác minh trong đợt này.

## Kiểm tra và phát hành

- Hai test helper dùng catalog thật, special ID, fallback chưa xếp hạng và
  chọn đúng hàng mode1 của bảng nguồn. Full JavaScript345 đạt.
- Browser baseline public M876: bốn ID × ba kích thước =12 trường hợp lệch
  source. Bản tích hợp: cả12 đạt nhãn và hình học gốc, không page error hay lệnh
  ghi bị chặn. Dữ liệu ID chỉ đổi cache trang của tài khoản QA, không ghi hạng.
- Staging riêng50 test đạt. Đợt này không sửa backend; không coi kết quả full
  Python của M875 là lượt chạy mới M877.

Đã push GitHub/master và cập nhật hai tệp frontend sau guard không còn kết nối
game/checkpoint mới lúc 09:40 UTC ngày 30/12/2026. Không restart backend;
PID32198 và cloudflared4392 giữ nguyên. Hai test Python chỉ ở staging, không
triển khai vào production. Backup code/SQLite:
`/srv/bb-html5/backups/before-team-m877-release-20261230094059Z`.

Origin/domain khớp2/2 hash; hai gzip khớp nội dung, health200, hai dịch vụ RUNNING
và log mới không có ERROR/Traceback. Browser public đã xác nhận đúng build,
không override code/catalog/ảnh; cả12 trường hợp đạt, không page error hoặc
lệnh ghi bị chặn. Không ghi điểm, hạng, vật phẩm hay đổi quyền sở hữu thật.

Ảnh/JSON public: `E:/ToolLo/KiemTien/reports/bangbang-team/m877/profile-section-public/`.
Bộ sáu PNG trước/sau giữ nguyên bytes và SHA ở workspace điều phối:
`reports/m877-deploy-review/REVIEW.html`.
