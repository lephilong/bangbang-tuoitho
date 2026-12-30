# M879 — ma trận mức sẵn sàng tính năng

## Mốc và cách đọc

Ma trận này đối chiếu code hiện có, báo cáo kiểm thử M872–M878 và nguồn client
Dark đã lưu. Nó không thay phép thử trận/giao dịch production. Runtime công khai
được xác minh gần nhất vẫn là M878 (`fc264e3`); master hiện có commit backend
`65b2aac` cho tìm tên chính xác và commit tài liệu `e88ca29`, chưa thấy bằng
chứng deploy các commit sau M878. Lượt rà public 40 màn × 3 kích thước do leader
đang kiểm tra lại vì trạng thái loading tạo false-positive; chưa dùng nó làm kết
luận pass JavaScript hay hành vi.

| Phần | Đã xác minh ở dự án | Còn thiếu hoặc giới hạn gốc |
|---|---|---|
| PvP, phòng, kết quả | Luồng phòng, về phòng/chơi lại và reconnect cùng trận có test hai tài khoản QA trên staging (M835/M838); combat có pipeline tải tài nguyên và kiểm tra budget. | Chưa có lượt đối chiếu mới đủ 10 người thật với Dark. M853 từng đo RTT game trung vị146,3ms, đỉnh216,3ms; đó là số cũ với 1 người+9 bot, không chứng minh ping hiện tại đã hết. Luật matchmaking/reconnect/thưởng của server Dark không công khai đầy đủ. |
| Xếp hạng | API và màn rank/Quân hàm/Guild/Team; VIP theo đúng chủ sở hữu và phần lớn huy hiệu/strip cấp/rank đã được kiểm tra M872/M874/M875/M877. | Tank/Pet/Lãng Mạn chưa có API/hợp đồng tương ứng. Strip PNG rank5 Dark còn thiếu; đang có ảnh tĩnh fallback. UI tìm trận/lịch sử chưa chứng minh tương đương màn Dark. |
| PvE đơn và Boss | Catalog 49 màn thường/44 khó; render nhiều viewport và phần thưởng có kiểm tra transaction, rollback, nhận lại và túi đầy (M837/M866). | Chưa xác nhận thắng toàn bộ màn hoặc luật phần thưởng mọi màn với máy chủ gốc. Hai tên node trong capture Dark (`Khai Hóa`, `Đồn Sấm Sét`) chưa map chắc chắn vào catalog. |
| PvE tổ đội | Đường tạo/chơi/settlement tồn tại; quyết toán, ví, EXP, kho, rollback và retry đã được kiểm tra trên SQLite cô lập (M870/M871). | Không có policy PvE tổ đội đang chơi được ở client Dark đã quan sát; không thể gọi cấu hình hiện tại là luật gốc. Chưa có lượt nhiều tài khoản production gần đây. |
| Guild, Team, Guild War | Khung Guild gốc và các thao tác có máy chủ: tạo, mời/nhận, quyền, cống hiến, kỹ năng, chat và mở trận Guild; hai tài khoản QA staging đã đi qua luồng (M836). Cột/huy hiệu rank, VIP Guild/Team được sửa M872/M874. | Mua lại/quà Guild giữ đóng vì thiếu hợp đồng tham khảo. Giới hạn cống hiến, quyền và phần thưởng riêng chỉ xác nhận theo server dự án; không suy ra parity thương mại. |
| Shop và giao dịch | ItemBuyAskFrame/CharAvatarGoodsFrame gốc; prepare → xác nhận → apply, biên nhận/idempotency, hủy và race được test cục bộ. Preview/cancel public đã test. | Không thực hiện mua/apply thật trong QA public; một số offer bị khóa theo trạng thái tài khoản. Ba icon nhỏ item2900009/2900012/2900013 chưa có bytes/hash gốc. |
| VIP | Trường VIP hiện tại đúng chủ ở login/update/rank/Guild/Team; huy hiệu, màu tên và dải level được kiểm tra. | Dark chưa mở mua/nạp VIP trong phiên đã quan sát; server dự án chưa phát S1049. Quy trình tích điểm/nạp/gia hạn và toàn bộ điều kiện quyền lợi chưa xác minh. Ảnh SVIP6 lớn thiếu; huy hiệu SV6 nhỏ là asset khác. |
| Vòng quay và Thần bí | 12 ô Vòng Quay May Mắn, thứ tự và jackpot đã được đối chiếu ảnh/text; thuật toán local dùng trọng số, giao dịch vé/quà chống trùng. | Trọng số hiện tại của vé3205528 và jackpot vẫn là cấu hình riêng; không có xác suất máy chủ gốc. Pool/giá/kỳ/tồn kho của MysteriousStore sáu ô cũng là cấu hình riêng. Vé Siêu Quay, Quả cầu thần bí và vòng VIP có hoạt động theo bảng thử nghiệm; các reward/pool/điều kiện ghi riêng trong `ROULETTE_RANK_AND_TOOLS.md` và `VIP_AND_WELFARE.md`. |
| Điểm danh, Online, hoạt động | Điểm danh tháng dùng SignInData và bảng 401 dòng cùng dự án, test đủ tháng/ngày có cấu hình; ActivityCenter có 23 mục và trạng thái điều kiện (M834/M840). | Online cao điểm, thưởng online toàn server và người quay lại có lịch/thưởng thử nghiệm riêng. Không gọi là lịch/quà gốc. Các mục thi đấu có handler/trận thử ở một số mode, nhưng map130/AI Santa và một số xác suất/thưởng vẫn chưa đủ nguồn. |
| Nhiệm vụ, thư, giftcode | 156 nhiệm vụ tải ổn định; EmailFrame và ActivityCenter gốc. Giftcode→thư, nhận thư, giới hạn hộp, rollback và idempotency có staging QA (M833/M834/M873). | Chưa bấm nhận mọi nhiệm vụ/quà trên tài khoản production. Reset mùa vụ, grant và điều kiện event không có dữ liệu thì vẫn là cấu hình riêng/chưa xác minh. |
| Bạn bè và xã hội | M878 cây Bạn bè/Sư Đồ/Sổ đen, scroll, header/level chạy và public QA ba viewport. M879 ghi được descriptor FriendsOptionFrame gốc. | Popup FriendsOptionFrame và menu native còn là công việc M879. Dark input là add-by-display-name (protocol701); mã exact-name adapter mới ở master `65b2aac` chưa có bằng chứng deploy/đối chiếu server resolution. API local không có dữ liệu Sư Đồ. |
| Tank/skin và hiệu ứng | 91 tank/325 skin có dependency được hỗ trợ; nhiều timeline gốc, suspend/resume, mask/filter, nested loop, xoay và pixel sample đã test (M838–M851). Level/rank fx và hiệu ứng Kim Cương Flash gốc đang chạy (M875/M876). | Chưa có đối chiếu cast trực tiếp đầy đủ mọi kỹ năng/skin với phiên Dark; một số pixel mép mask và tổ hợp body/cannon chưa chứng nhận. PNG strip Kim Cương Dark vẫn thiếu; SWF Flash fallback không phải PNG parity. |
| Giải đấu vui vẻ, Hỏa lực, Bóng lửa/Santa | Map80/81, Santa art, quà bay, một phần skill/AI client và arena test có source evidence; Hỏa lực/Happy/Fireball có handler và cấu hình trận riêng ở các báo cáo arena. | Happy/Fireball còn chính sách thử riêng về queue/map/reward. Bóng lửa vẫn chạy map34 thử, không phải map130. Chưa có `suicide01_ai`, điều kiện chuyển wave/mốc beginSecond máy chủ gốc; các lựa chọn tuần, ném quà và phần thưởng còn giới hạn đã ghi trong `ARENA_EVENTS_P.md`/`ARENA_EVENTS_Q.md`. |

## Trạng thái kiểm tra tổng

Leader báo full Python hiện có 260 pass, 1 skip. Con số này xác nhận bộ hồi quy
trong codebase, không xác nhận các thao tác mua, nhận thưởng, trận đông người hay
so khớp mọi màn với Dark. Những QA gần đây chủ yếu public read-only/fixture; vì
vậy không lấy screenshot fixture làm bằng chứng ledger production đã đổi đúng.

Nguồn chi tiết theo nhóm: `BB_DARK_PARITY_M872_RESULTS.md` tới
`BB_DARK_PARITY_M878_RESULTS.md`, `M840_ORIGINAL_EVENT_RULES.md`,
`M841_WHEEL_MYSTERY_RULES.md`, `M835_REMATCH.md`, `M836_GUILD_NATIVE.md`,
`M837_PROGRESS_DELIVERY.md`, `M838_COVERAGE_RECONNECT.md` và các báo cáo
`ARENA_EVENTS*.md`. M879 popup source tại `M879_FRIEND_OPTIONS_SOURCE.md`.

## Thứ tự việc có thể kiểm chứng tiếp

1. Ghép descriptor `FriendsOptionFrame` gốc vào popup M879, nối những thao tác
   có route được hỗ trợ và để mục chưa có API ở trạng thái đúng nguồn. Kiểm tra
   exact-name ambiguity, 3 viewport và popup/keyboard dismissal.
2. Xong lượt public read-only 40×3 với trạng thái loading ổn định; tách visual
   defect thật khỏi thời gian tải. Không dùng lượt này thay thử tương tác nghiệp vụ.
3. Tiếp tục dò đúng hash cho ba icon nhỏ, SVIP6 lớn và Diamond PNG; chỉ tích hợp
   bytes khớp nguồn, nếu không thì giữ rõ phương án fallback hiện tại.
4. Sau đó ưu tiên nguồn còn thiếu cho map130/wave/Santa và các luật xác suất,
   pool, reward đang dùng cấu hình riêng. Không mở khóa bằng cách đoán.
