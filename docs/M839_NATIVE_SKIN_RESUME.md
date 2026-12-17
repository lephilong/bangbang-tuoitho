# M839 — Phát lại hiệu ứng skin từ SWF gốc

Bản phát hành `bb-native-skin-resume-20261217aa`.

Người dùng báo skin Barbatos đứng im ngay khi vào gara. Kiểm tra gara bằng tài khoản QA riêng xác nhận mẫu đang hiển thị là external 10685, source `zh_CN/avatar/gangzhua_pf02.swf`, timeline gốc 16 frame ở 24 fps. Source `AvatarLite.as`/`AvatarView.as` tải MovieClip qua CLoader; `InitTankAvatarProxy.as` ghép thân tank, hiệu ứng bậc master và vòng sáng đang trang bị. Không thay những quy tắc này bằng hiệu ứng vẽ thêm.

Đã tái hiện một đường gây đứng hình: bộ phát Ruffle đã suspend nhưng owner vẫn active, khi màn hình báo visible thì M82MenuAnimations bỏ qua vì active=true. Kiểm tra ảnh thực tế trước sửa: ban đầu 4 mẫu hình khác nhau; sau suspend + visibility chỉ 1 hình đứng. Đây là mô phỏng vòng đời renderer, chưa phải log trực tiếp từ phiên Chrome của người dùng.

Sửa: khi movie được phép chạy và owner vẫn active, tiếp tục instance đã tải bằng API resume sau readyState>=2. Giữ SWF, vị trí timeline và instance; không tải lại hoặc chuyển về frame đầu. Nếu renderer không thể resume, giải phóng renderer đó và bật atlas animation được trích từ cùng nguồn; tránh canvas đứng che hình dự phòng.

Kiểm tra sau sửa: cùng phép thử trên gara đầy danh sách Barbatos, 5 mẫu hình ban đầu và 5 mẫu hình sau khôi phục; không lỗi JavaScript. 179 kiểm thử JavaScript qua, gồm active/resume, chưa ready, đã tháo DOM và renderer lỗi. Đợt này chỉ đổi frontend, không cần restart game.

Đã phát hành và kiểm tra ba tệp công khai khớp SHA. Thử trên production bằng cửa sổ ẩn danh riêng, không đăng nhập tài khoản game: sau suspend/visibility, portrait Barbatos có 7 mẫu hình khác nhau trong chuỗi ảnh cuối, không lỗi JS. GIF ghi từ bộ phát thật lưu trong workspace nhiệm vụ tại `outputs/barbatos-native-motion.gif`. Kiểm tra riêng bytes/hash của SWF công khai cũng khớp descriptor gốc.

Nguồn SWF nguyên gốc giữ nguyên SHA-256 `492153a5ad2a62660bd6a96507cb0686cee8d4f85cbf66bfe71e011bebaef7e2`; wrapper chỉ mở rộng viewport, tag stream nguồn/render cùng `2c2f38bc9d008eb91aec2a8fb2607d82d776f2f0fb9316589dfe7d83ec73b2fd`. Không thay kỹ năng, sát thương hoặc tài sản tài khoản trong đợt sửa animation.

Về mức độ bám bản gốc: bản HTML5 vẫn là bản chuyển thể client và máy chủ riêng. Những quy tắc chưa có source máy chủ gốc (ví dụ xác suất quay, pool cửa hàng, một số luật sự kiện) đang dùng chính sách máy chủ này và chưa được xác nhận giống nguyên bản. Chỉ chứng cứ catalog hoặc số test qua không đủ kết luận mọi hiệu ứng/kỹ năng đã giống bản gốc. Tiếp tục đối chiếu theo ActionScript, SWF và dữ liệu cùng phiên bản; ghi riêng phần client gốc, phần chuyển thể và phần chưa có bằng chứng.
