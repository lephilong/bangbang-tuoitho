# Hỏa lực và rà sáu phiên sự kiện còn lại

Bản `bb-firepower-20261219m` mở hai phiên **401/402 Hỏa lực** bằng trận 5v5
và thư thưởng thật. Tổng hiện có 19/23 lối vào hoạt động đã có handler;
**4 phiên 3/5/403/404 vẫn chưa hoàn tất và còn khóa**. Đây không phải xác nhận
đã hoàn thiện toàn bộ game hoặc giống hoàn toàn Netzone.

## Dữ liệu nguồn được bổ sung

Xem [bản trích nguồn](evidence/FIREPOWER_SOURCE.json). Đã đọc Activity,
RuleDescription, Skill, Buff, Effect, Map và TankActParam từ snapshot đang có;
chỉ lấy bảng mẫu, không xuất dữ liệu tài khoản.

- Activity 401/402: cấp 8; Thứ Ba/Năm/Bảy, 17–18h và 12–13h, giờ Việt Nam.
- RuleDescription 2: ít nhất 5 tank vĩnh viễn; hai phe; đồng đội không trùng tank.
- Chuỗi Effect 10400234–37 nối bốn buff cùng mã: hồi chiêu −80%, HP +50%,
  tốc bắn +50%, thời gian khống chế −50%.
- Skill 1040024 mô tả cũ ghi giảm hồi chiêu 50% và tăng HP 100%, **mâu thuẫn**
  với các trường buff −80%/+50%. Runtime dùng trường buff, giữ cả hai để đối chiếu.
- Các hệ số Hỏa lực này đã có trong nguồn, không còn được ghi là thiếu.

## Luồng có thể chơi

Trung tâm sự kiện → Hỏa lực → Tìm trận. Nhân vật phải đang có kết nối native
và ở sảnh. Máy chủ kiểm tra cấp và số tank từ database, không tin danh sách
client gửi. Đủ 10 người, máy chủ đặt hai phe 5 người, gán tank ban đầu khác nhau
trong mỗi phe rồi mở 60 giây chọn tank. Có thể chọn tank vĩnh viễn khác đang sở hữu,
nhưng đồng đội không trùng. Tank chính của gara được giữ và khôi phục sau trận.

Điều kiện được kiểm tra lại lúc tạo arena. Nếu thiếu người, đổi tài khoản,
đổi quyền sở hữu hoặc đã qua giờ mở, không bắt đầu trận. Phòng không vào danh sách
phòng thường, không nhận bot, người ngoài không thể tham gia hay sửa phe/map.
Rời trong lúc chọn tank hủy phòng; sau trận về sảnh, không tái đấu thành phòng thường.

Các chỉ số nằm trong snapshot phòng/trận do máy chủ cấp, không đổi bảng tank dùng
chung hoặc tank trong gara. Cả 91 lớp tank được kiểm tra khởi tạo với hệ số nguồn;
lưu/khôi phục arena không áp dụng hệ số lần hai.

## Cấu hình riêng, công bố ngay trong bảng sự kiện

- Map 19 Robo–Star Wars; 240 giây hoặc 25 hạ gục; hai phe 5 người thật.
  Source Activity không chỉ định bản đồ cho Hỏa lực; chưa xác minh map của Netzone.
- Hồi sinh 1 giây, bảo hộ hồi sinh hiện có giữ nguyên; chưa có thời gian hồi sinh gốc.
- Ghép FIFO đủ 10 người, không bot. Chờ tối đa 180 giây, hủy khi hết phiên,
  mất kết nối native hoặc đổi phòng. Hàng chờ không sống qua lần khởi động máy chủ.
- Mỗi người tối đa 3 trận có quà/ngày Việt Nam, gộp hai phiên; mỗi trận
  **20 Ruby (3000052) + 20 Sắt (3000001)**, không thu phí. Đây là lượng quà riêng,
  không suy ra từ danh sách vật phẩm xem trước và không tự nhận là quà gốc.
- Chỉ ghi quà khi trận thật kết thúc, dài ít nhất 60 giây, cả 10 người đã vào
  trận và không ai bỏ cuộc. Bỏ cuộc khác với mất mạng tạm thời rồi kết nối lại.
- Quà ghi trong cùng giao dịch quyết toán trận; outbox thử gửi lại nếu thư đầy.
  Mỗi người/mỗi UUID trận một lần; thư native nhận lại không nhân đôi vật phẩm.
- Hệ số hồi chiêu nhân sau điều chỉnh trang bị hiện có, áp dụng cả kỹ năng Guild
  và nạp lượt; Q không bị giảm thêm 80% ngoài hệ số tốc bắn.
- Giảm khống chế áp dụng thời gian buff; không tự đổi quãng đường hất/đẩy.
  Chưa xác minh mọi tổ hợp trang bị, biến hình và di chuyển cưỡng bức với máy chủ gốc.
- Transport phòng vẫn dùng loại PvP 2 để tương thích client hiện có; luật Hỏa lực
  được bật bằng snapshot riêng, không tăng điểm rank. HUD ghi rõ Hỏa lực.

## Bốn phiên chưa mở: có bằng chứng mới nhưng chưa có arena đúng nguồn

| ID | Đã xác minh thêm | Còn thiếu |
| --- | --- | --- |
| 3, 5 Vui vẻ | Source là **đấu cá nhân**, không phải đổi tên trận hai phe; map 80/81, 240 giây; phá vật cản/đánh NPC có thể rơi thẻ; hạ người hạng cao hơn được điểm | Đã lấy file gốc 80/81 từ CF4VN và xác minh ID/kích thước; chưa chuyển sang hình học/renderer runtime. Header file ghi 300 giây, khác bảng nguồn offline 240 giây; điểm từng hành động, xác suất thẻ, quà theo hạng, arena FFA và quyết toán cá nhân chưa hoàn tất |
| 403, 404 Bóng lửa | Map **130**, 300 giây/25 hạ; buff HP +200%; Q thường 1040061 có CD 8000ms/tầm 528; mô tả và Effect xác nhận 5% HP tối đa; nham thạch mô tả 15% HP/giây, chậm 50%; có 5 dạng bóng lửa và 6 dạng Space trong bảng Skill | Chưa có hình học/tài nguyên map 130 trong runtime và renderer; chưa khôi phục đầy đủ va chạm/lực đẩy/chuỗi hiệu ứng đạo cụ; chưa xác minh danh sách 8 tank theo tuần, phát sinh đạo cụ và thưởng gốc |

Các setting `battle_map_80`, `_81`, `_130` đều chưa có; catalog Netzone đã lưu cũng
không chứa ba map này. Đã đối chiếu manifest và toàn bộ cây công khai của
[repository Offline](https://github.com/VuongGiaKayn98/BangBang_Offline): manifest
có tên ba map, nhưng các file được trỏ tới không có trong cây repo. Hai file 80/81
được tìm thấy trực tiếp trên CF4VN; mỗi file 1656×1656, version 1006, hash được
lưu trong bằng chứng. File 130 trả 404 ở các đường dẫn `/rez/` đã thử trên hai site;
điều này không chứng minh không còn đường dẫn khác. Không mở bằng cách cho chạy
PvP thường hoặc tự vẽ bản đồ rồi tuyên bố giống bản gốc. Các dữ liệu mới không
đồng nghĩa đã kiểm thử trải nghiệm Bóng lửa hoặc Vui vẻ.

## Kiểm tra

- Python: 209 ca chạy, 1 bỏ qua vì fixture native local, không thất bại.
- JavaScript: 269 ca đạt; kiểm tra route cập nhật 19 có handler / 4 còn khóa.
- Bản sao DB riêng: ghép 10 nhân vật qua RoomHub; chọn tank khác nhau; tạo
  BattleArena 5v5; hệ số HP/tốc bắn; hồi chiêu cả 91 tank; câm lặng 2000→1000ms;
  hồi sinh 1 giây; checkpoint giữ chỉ số; quyết toán và 10 thư thưởng;
  nhận thư native hai lần vẫn chỉ có 20 Ruby + 20 Sắt.
- Browser headless riêng trên staging: đăng ký/đăng nhập QA, hai lối vào Hỏa lực,
  xác thực API, chặn ngoài giờ cả UI/API, hiển thị nguồn/luật riêng, 390px không cắt,
  không có lỗi JavaScript. Không thao tác trình duyệt cá nhân.
- Chưa diễn tập 10 máy khách browser bắn đồng thời qua đường mạng thực tế.

## Phát hành

Bản trước và bản này được gộp trong cùng ứng viên phát hành. Website chỉ được
khởi động lại sau ba lần kiểm tra không còn kết nối native, cách nhau 15 giây.
Trạng thái cụ thể được ghi trong evidence kiểm tra; không coi “đã xếp hàng” là
“đã lên website”. GitHub có mã nguồn mới ngay sau khi push thành công.


### Trạng thái đã kiểm tra khi bàn giao

Mã runtime [b58f27a](https://github.com/lephilong/bangbang-tuoitho/commit/b58f27a9d2d2fc73c85e7bf4cc6e9a2ca9666b82)
đã đẩy lên `master` và `codex/lobby-hud-reference`. Đã xác minh cả 35 file
ứng viên trên staging và preimage production khớp baseline i. Bản này gộp cả
các thay đổi j/k/l chưa được phát hành trước đó.

**Website chưa chạy bản m tại lần kiểm tra này.** Trình duyệt riêng tải website
HTTP 200, thấy đăng nhập và build `bb-source-extras-20261219i`. Máy chủ vẫn có
2 kết nối native, dịch vụ production khỏe và chưa bị khởi động lại.

Job `/srv/bb-html5/backups/queued-firepower-b58f27a9d2d2` đã chạy, thay job l
đang chờ trước đó. Khi đủ khoảng trống, job kiểm tra hash, sao lưu code/DB,
triển khai và kiểm tra origin; có rollback code nếu thất bại. Job chờ tối đa
24 giờ. Một trình kiểm tra headless riêng chờ triển khai xong để so hash 11
file công khai và kiểm tra đăng nhập. Trạng thái remote nằm trong `status.json`
và `public-status.json` của job; không tự coi các bước đang chờ là đã thành công.

[Bằng chứng kiểm tra và trạng thái bàn giao](evidence/FIREPOWER_VALIDATION.json)
giữ riêng phần đã đạt và phần chưa xác minh.
