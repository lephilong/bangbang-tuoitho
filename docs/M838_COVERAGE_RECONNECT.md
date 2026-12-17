# M838 — Kiểm tra catalog, nối lại trận và camera

Kiểm tra trên bản production M837 (`bb-netzone-progress-20261216z`) và staging cùng mã. Không thay đổi runtime chỉ để tạo một phiên bản website mới.

- 91 tank, sáu cấp ngoại hình gốc và 325 skin: tổng 871 scene dependency đều được hỗ trợ. Bao gồm 13 ngoại hình gốc đã được máy chủ phê duyệt thay thế dữ liệu TankUp cũ. Truy vấn chỉ đọc cấu hình xác nhận bảng thay thế staging/production giống nhau. Không dùng ID ngoại hình lưu trữ cũ để kết luận nhầm thiếu tài nguyên.
- Đối chiếu các field kỹ năng trong TankSkinAttr của Netzone với catalog đã merge. Các skin không có override thuộc tính thừa hưởng tank gốc; đây không phải tài nguyên bị thiếu. Riêng raw reference 10701 gán 648xxx (Hỏa Vũ) cho Xe Bí Ngô II; giữ bản sửa M821 dùng 327xxx đúng tank, chưa tự sao chép sự khác biệt đó.
- Hai tài khoản QA riêng vào một trận PvP, tải lại trang của một người, tự nối lại đúng sceneId và tiếp tục render; người kia giữ nguyên trận. Không lỗi JavaScript. Không đăng nhập tài khoản game production.
- Kiểm tra camera chờ hai giây sau khi bị hạ, chỉ chọn đồng đội còn sống, từ chối đối thủ, đổi người khi đồng đội bị hạ, trở về bản thân khi hồi sinh, vô hiệu hóa khi có kết quả và bỏ camera cũ khi checkpoint mới dùng lại sceneId. Camera không sửa actor/gameplay.

Giới hạn đối chiếu trực tiếp mới: ngày 17/12 đường dẫn https://netzone.id.vn/play chuyển sang trang Bang Bang Dark tại bangbangdark.com. Đăng nhập tài khoản tham khảo được cung cấp thành công ở trang web, nhưng bước vào game hiện yêu cầu xác minh Cloudflare thủ công. Không vượt qua bước xác minh và không sử dụng trình duyệt/máy tính đang mở của người dùng. Chưa xác nhận bằng trận trực tiếp từng kỹ năng/skin của bản mới; không tuyên bố “giống 100%”.

Chứng cứ trong workspace nhiệm vụ: netzone-all-tank-skin-audit.json, netzone-approved-base-visuals.json, netzone-reconnect-stage-browser.json, netzone-current-reference-inspection.json và ảnh màn hình xác minh tham khảo. Các báo cáo chỉ chứa cấu hình/counter và QA, không chứa mật khẩu/token.

Mốc kiểm tra cuối đợt: 125 Python, 175 JavaScript đều qua. Nhật ký staging không có exception trong các kiểm tra cuối; production đã kiểm tra hash origin/public và màn hình đăng nhập sau M837.
