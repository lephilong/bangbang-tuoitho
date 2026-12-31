# M881 — báo danh và Lửa Trại bằng UI gốc

## Nguồn quan sát

Bundle công khai đã tải qua trình duyệt bình thường:
`https://bangbangdark.com/html5/client-6a4c369708bb6d6800e4.js`,
SHA-256 `6a4c369708bb6d6800e467e112f6c98ab834a85ae584d3e7dfc9a0faa859681b`.
Offset bên dưới tính theo ký tự sau khi giải mã UTF-8, không phải byte.

| Renderer | Khoảng ký tự | SHA-256 slice |
|---|---|---|
| SigninAwardFrame | 1345015–1348637 | `5d5ee990cd26fe3f075380570cab4434bb4c72567f9acdf193c3e0050ea92ab6` |
| BonfireActFrame | 1628290–1635654 | `81f88bdc1142c6d1ce3857e263af3dd342f3be9f33a70834c8329d890ef8f31f` |
| Ve, thanh cuộn | 916735–918708 | `3e5c51ee52946b720419aabdc31c9eed50bad5589edb9df5fafdc13d64e0b3dc` |

Descriptor giữ nguyên từ `m832_meta_catalog.js`; ảnh gốc giữ nguyên byte từ
catalog sự kiện/tank đã có, không vẽ lại. CSS thanh cuộn và ô quà VIP được
đối chiếu với stylesheet nguồn SHA-256
`aa6ea5c91c2fe6df00c8c4da718328599b444e14a3ae096c0b11a99912140abd`.
Không tải nhạc, không giải mã hay vượt qua bảo vệ các URL `/p/*.bin`.
Dữ liệu tài khoản thật, cookie, mật khẩu và ảnh kiểm tra tài khoản không được
đưa vào repository hay dùng làm số dư/vật phẩm khởi tạo.

## Báo danh

- Cột phải của source dùng quà `nVipGift` của cấp VIP đang còn hạn, khác
  `dailyContents` của quà tháng. Non-VIP chỉ xem mẫu VIP1 theo renderer gốc.
  API thêm `signin.vipGift` để cung cấp đúng dữ liệu xem trước từ bảng gốc.
  Không thay logic điểm danh, không phát quà VIP và không mở rộng allowlist
  `open_pack` sang mọi gói VIP.
- Dùng sáu node `comItem0..5` của `VipGiftItemsFrame`; ô 50×50 tại x566,
  y120+60×index. Ảnh nền là `StageAwardItemFrame._50`/
  `ConvertItemBox_50x50.png` gốc đã có trong descriptor. CSS ảnh 44×44 inset3,
  số lượng nằm góc phải dưới theo source, không giữ cột thẻ tự dựng.
- Lịch dùng marker ngày hiện tại/ngày đã qua, grayscale ảnh ngày bỏ lỡ và
  công thức thanh tích lũy có truncation của source `K6`. Nút báo danh dùng
  đúng disabledSkin, không chỉ giảm opacity của nút thường.
- Bỏ nút tự thêm “Mở quà điểm danh”. Hộp đã nhận vẫn mở được bằng nút Xài
  trong Kho, xem `QA_M881_FIXED_PACK_INVENTORY.md`.

## Lửa Trại

- Phục hồi nền 9 miếng gốc và vị trí tiêu đề; bỏ viền, bóng và 9 ô tiến độ
  tự vẽ. Giữ movie lửa gốc đã có, không thêm particle hoặc chuyển động giả.
- `lstQuest` rộng328, row330, bước65. Thanh cuộn dọc x775/y120, 18×174;
  thanh ngang x87/y491, 326×18, bước55. Adapter dùng đúng ảnh thanh cuộn
  `flow.scrollbar_*`, có dọn listener, observer và RAF khi đóng.
- Công thức đổi giữ frame365×100, đầu vào x14/y17/57×57, đầu ra
  x284/y5/76×76, nút căn dọc -7. Khung phẩm chất lấy các PNG gốc
  `m85.tank.bg2_*`; không thay bằng border CSS hoặc asset tự vẽ.
- Bỏ nút mở rương/nhận Mảnh Củi tự thêm ở y530 ngoài frame gốc. Rương mở
  qua Kho. Nhiệm vụ 10 trận xếp hạng/ngày của dự án được chuyển vào nhóm
  hoạt động trong `MainQuestesFrame`, dùng nút nhận thưởng sẵn có.

## Adapter và phần chưa xác minh

Nhiệm vụ Tiếp tế Lửa trại ID9907999 là **cấu hình local hiện có**, không phải
ID hoặc luật đã phục hồi từ server Dark. Nó gọi lại giao dịch `wood_quest`
cũ, cùng operationId/biên nhận, không tạo thêm đường phát thưởng độc lập.

Source Dark đang hiển thị mô tả Lửa Trại theo tổng server và đặt lại hằng
ngày. Dự án trước đợt này có luật mốc cá nhân tích lũy và quyền thưởng đã
lưu. M881 giữ luật/dữ liệu ấy; không đổi hoặc xóa tiến độ người chơi dựa
trên một mô tả client. Cần bằng chứng backend trước khi gọi hai luật là
tương đương. Danh sách trứng, tỷ lệ rơi và settlement cũng không được suy
ra từ ảnh hay tên component.

Kiểm thử thực tế, build và bằng chứng phát hành được ghi trong
`BB_DARK_PARITY_M881_RESULTS.md` sau nghiệm thu, không coi tài liệu nguồn
này là bằng chứng đã triển khai.
