# M852 — giảm tải khởi động và bộ nhớ sảnh

Đã phát hành `bb-latency-20261217aq` lên https://bangbang.goltong.io.vn/html5/. Sửa việc sảnh tải/giữ toàn bộ timeline combat PvE trước khi đăng nhập. **Độ trễ đường truyền công khai vẫn còn; chưa xác nhận đã hết ping cao hoặc mọi tình huống lag.**

## Nguyên nhân đã tái hiện và thay đổi

Một lần mở mới tải khoảng 9,99 MB; riêng `m81314_assets_catalog.json` là 3,59 MB gzip / 63,38 MB giải nén. Trên đường truyền giả lập 1,5 Mbps, độ trễ 150 ms, bản cũ mất 65,78 giây tới giao diện sẵn sàng, vượt watchdog 60 giây. Đây là feedback đỏ chạy qua đường khởi động thực, không phải sửa số ping trên HUD.

Thêm `m852_pve_menu_catalog.json`: 10,57 MB giải nén / 1,02 MB gzip, ghim SHA riêng và SHA nguồn đầy đủ. Chỉ giữ metadata, toàn bộ bảng luật trợ thủ/PvE, 49 lựa chọn bản đồ, thông tin skin và 30 tập timeline UI còn được sử dụng. Builder xác định đồ thị tham chiếu UI; không sửa byte của các catalog đã phát hành. Loader combat tiếp tục tải toàn bộ source cũ khi cần và từ chối catalog menu. Không cắt animation, đổi FPS, giảm chất lượng hay sửa luật combat.

Bắt đầu các yêu cầu catalog độc lập cùng lúc thay cho ba đợt nối tiếp, giữ thứ tự kiểm nguồn/merge. Bỏ preload Ruffle lúc còn splash; cơ chế tải runtime khi cần và warm-up sau khi UI sẵn sàng vẫn còn. Giữ URL của các module không thay đổi để người chơi dùng lại cache sau cập nhật.

## Kết quả đo

Đo công khai bằng Chrome headless riêng, không điều khiển trình duyệt/desktop của người dùng:

- Mạng chậm, cold: 65,78 → 42,10 giây; tải 9,99 → 7,33 MB. Warm: 4,67 → 4,20 giây.
- Long task dài nhất khi cold: 457 → 347 ms.
- Heap JS sảnh: baseline công khai 345,69 MB; staging sau sửa 98,17 MB, cùng luồng đăng nhập/đo. Đây là usedJSHeapSize tại thời điểm đo, có thể dao động theo GC.
- Ngân sách thử nghiệm 20 giây **chưa đạt** trên mạng 1,5 Mbps; script vẫn báo đỏ, không đổi ngưỡng để gọi là đạt. Tổng tài nguyên khi tải mới vẫn khoảng 7,33 MB. Một lượt đo trùng bộ Node bị chậm 67,7 giây đã loại khỏi so sánh và giữ bằng chứng ở thư mục task.

RTT của WebSocket control công khai trước sửa 124,91–134,11 ms, native HUD 120–134 ms; staging qua đường SSH riêng thấp hơn đáng kể. Control ping cũng đi qua tuyến công khai nhưng không chạy luật combat. Điều này xác nhận có độ trễ nền của đường truyền, chưa đủ quy lỗi riêng cho Cloudflare hoặc cam kết ping sẽ giảm với thay đổi client. Không sửa cơ chế đo/số hiển thị ping, cấu hình tunnel dùng chung hoặc backend.

## Kiểm tra và giới hạn

236 kiểm thử JS đạt. Regression mới đi qua M8UIAssets.load, xác nhận không fetch 63 MB combat ở boot; kiểm hash, ngân sách bytes, bảng luật, lựa chọn 49 map, icon/trợ thủ, toàn bộ UI đã hydrate, từ chối catalog menu ở combat và transport bị sửa. Hai skin 10648/10701 vẫn mở đúng, thứ tự load menu→battle vẫn qua.

Staging: đăng nhập QA mới, mở gara/shop/PvE/trợ thủ, không lỗi JS/alert. PvE chương đầu có 5 trạm, panel trợ thủ mở được. Trận 6 actor (1 người QA + 5 bot) vào được scene; trong khoảng 13 giây đo sau vào trận không có long task >50 ms, ping staging 9–57 ms. Đây là smoke test, chưa phải bài stress nhiều người/nhiều kỹ năng.

Bằng chứng số đo: [M852_LATENCY_BASELINE.json](evidence/M852_LATENCY_BASELINE.json). Bản frontend phát hành nóng, có backup và kiểm SHA/gzip qua origin; không restart backend. Xác minh công khai và trận QA sau phát hành được ghi bổ sung bên dưới.

## Kiểm tra bổ sung: CSS chặn khởi động

Lượt đo độc lập trên mạng thường vẫn có cold boot 46,30 giây: ba CSS nhỏ chờ TTFB 41,79–42,10 giây. Vì vậy bản giảm dữ liệu AO chưa đủ để gọi lỗi tải chậm đã xử lý; không quy mọi lượt chậm cho dữ liệu lớn hoặc cho bộ test chạy đồng thời.

Bản AP gom 32 link stylesheet lúc boot thành một file 211.587 byte, inline các import theo đúng cascade; không sửa file CSS gốc. Chrome CSSOM của bộ cũ và bundle đều có đúng 2.022 quy tắc canonical, nội dung/thứ tự bằng nhau. Builder giữ nguyên đường dẫn tài nguyên tương đối và xuất lại cùng SHA. [CSSOM](evidence/M852_CSSOM_PARITY.json).

Sau AP, ba context Chrome mới độc lập trên domain công khai đạt 4,61 / 4,24 / 4,27 giây tới UI sẵn sàng; mỗi lượt 215 resource, không lỗi JS. Cả ba qua ngân sách 20 giây trên mạng thường. Đây là ba phép đo, không phải bảo đảm mọi ISP/lượt tải không còn stall; đường 1,5 Mbps ở bản AO vẫn cần khoảng 42 giây và chưa đạt ngân sách đó.

Trận công khai bằng tài khoản QA riêng đã vào scene 6 actor trên AO: 12 giây đo không có long task >50 ms; RTT thực 132–167 ms. Heap sảnh công khai sau sửa 100,69 MB so với 345,69 MB baseline. Control pong công khai sau sửa 130,00–133,06 ms; không có bằng chứng ping nền đường truyền đã giảm. AP chỉ đổi cách đóng gói CSS với CSSOM đã đối chiếu; không đổi renderer/combat/network so với trận AO. Không dùng tài khoản hoặc phiên trình duyệt người dùng.

Cả 6 frontend file của AP được đọc từ domain công khai, SHA khớp checkout, UI boot xong và splash gỡ; origin gzip cũng đã kiểm. [SHA công khai](evidence/M852_PUBLIC_FILES.json). Backup cuối `/srv/bb-html5/backups/before-latency-deploy-20261217T155622Z`. Không restart backend hoặc tunnel dùng chung. Chưa đổi DNS/tuyến WebSocket; ping nền khoảng 130 ms còn tồn tại. Việc tách menu làm lần đầu vào trận tải thêm bản combat đầy đủ; không giảm hoặc lược dữ liệu kỹ năng.

Bản đóng gói cuối AQ bỏ một dòng trắng thừa cuối CSS (211.586 byte), đổi cache version; CSSOM vẫn bằng 2.022 quy tắc, 4 regression boot chạy lại đạt. Ba số đo cold ở trên thuộc AP có cùng rules. Sáu file AQ được kiểm SHA công khai lại. Backup cuối AQ `/srv/bb-html5/backups/before-latency-deploy-20261217T160118Z`; stage đã dừng sau đối chiếu CSS cuối.

Lượt xác minh AQ cuối đo trực tiếp UI sẵn sàng sau HTML commit: 4,675 giây, splash đã gỡ và6 SHA công khai khớp. Một lượt xác minh trước đó timeout ở điều kiện DOMContentLoaded30s, không chụp được trạng thái UI giữa chừng; giữ giới hạn này, không gọi mọi stall mạng đã hết.
