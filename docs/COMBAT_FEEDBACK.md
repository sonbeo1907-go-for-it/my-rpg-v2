## Địch ra tay trước khi vào trận

Khi địch mở màn một đợt PvE, thanh trên hàng địch báo tên và kỹ năng thật trước khi hiện thay đổi HP/MP. Nhịp báo kéo dài 1 giây ở tốc độ thường, 550 ms ở tốc độ nhanh. Thanh tiếp tục ghi hành động của địch cạnh đội hình kể cả khi tắt Nhật ký chiến đấu. Vận sức hiện là chuẩn bị. Tự động và Đấu Trường dùng nhịp hiện có. Quy tắc chỉ đổi thời điểm hiển thị; AI, chỉ số tốc độ và thứ tự lượt giữ nguyên.

## VFX Nguyệt của Luna và đồng đội

Mặt trăng là mô-típ chung của bảy VFX. Hai kỹ năng đầu của Luna dùng chung cánh hoa và bóng song cửa. Ước Hẹn Ngoài Song Cửa có thêm một nhịp nhẹ tại hàng đồng đội khi cấp buff thành công. Lời Hát Chạm Chân Trời dùng sóng trăng với điểm nhấn theo hệ của đòn cuối vòng. Cả hai tách khỏi hoạt ảnh chuyển nền.

- Shashthi dùng vòng nghi lễ và ánh trăng cho Ánh Trăng Giáng Phúc đầu vòng.
- Bianca dùng trăng khắc trên dấu sáp khi Hạt Giống Bội Thu đáp hiệu lệnh Thu Lời Dưới Trăng. Dấu xuất hiện một lần, mầm cây lóe theo từng hit thực tế.
- Phyllis dùng ánh đèn dầu, trăng tím bạc và bóng mũi kích khi Bài Ca Vô Danh đáp hiệu lệnh Cho Những Tên Chưa Khắc. Mỗi nhịp Liên kích có một VFX diện rộng.
- Elsavetta dùng ngọn đèn khắc trăng cho đòn cá nhân đầu vòng của Lời Ca Mở Lối.
- Maria dùng dấu nhật thực và vết cháy cho Xin Thiêu Hết Tội Lỗi Này. Luồng Hỏa–Nguyệt xuất hiện khi Chúc Phúc thực sự đánh theo hiệu lệnh.

Hiệu lệnh nhận diện theo cả kỹ năng nguồn và thực thể gây sát thương. Đợt đánh tự động của Chúc Phúc dùng VFX chung. Khiên hấp thụ sát thương vẫn cho dấu chạm. Chế độ giảm chuyển động gom các nhịp VFX trùng vị trí thành dấu tĩnh; số sát thương giữ nguyên.

## VFX Nguyệt của Noelle và Flynn · 05/12/2026

Mạch Sét Dẫn Lối tạo bánh răng và trăng lưỡi liềm tại từng địch nhận sát thương Nguyệt vào HP hoặc khiên. Đòn Lôi thông thường dùng hiệu ứng sét cũ. Kỹ năng 3 của Flynn dùng hai vệt kích xanh tím chéo thẳng, có tia sét xanh trắng gãy khúc chạy dọc thân kích, từ bên phải sang bên trái, cách nhau 200 ms ở tốc độ thường. Vệt trái rộng hơn và đi kèm số sát thương cá nhân. Nếu Lôi Sấm Thịnh Nộ thực sự đáp hiệu lệnh, hai vệt xuất hiện đồng thời 500 ms sau nhịp trái và dùng số sát thương của nguồn Chúc Phúc. Tốc độ nhanh rút gọn các nhịp. Chế độ giảm chuyển động hiện dấu chạm tĩnh. Hoạt ảnh dùng hai đợt sát thương hiện có, không tạo thêm hit.

# Trình bày hành động chiến đấu

Kết quả chiến đấu do engine giải quyết như trước. UI đọc sự kiện có cấu trúc, không phân tích battle log, không chọn mục tiêu lại, không dùng RNG. Không thay đổi save.

## Bạo Kích

Đọc critical từ damage event: số lớn hơn và “BẠO KÍCH!” ở trên, cả khi khiên chặn toàn bộ. Không thêm RNG, không lặp crit sang heal/né. Giảm chuyển động giữ số và nhãn rõ ràng. Xem [CRITICAL_DAMAGE](CRITICAL_DAMAGE.md).

## Nhịp hành động

- Kỹ năng/đánh thường hiện tên trên người thi triển. Tấn công tiến 7px về phía đối phương; hỗ trợ nhấc 3px. Dùng `translate`, không thay bố cục.
- Sau 120ms ở tốc độ thường, hiện hit đầu; các hit tiếp theo cách 85ms. Tốc độ nhanh là 35ms/25ms. Có giới hạn hoạt ảnh và chờ trình bày theo timeline để lượt kế không đè lên các nhịp chưa xong.
- Nội tại kích hoạt thật chỉ sáng viền và hiện tên, không tiến lên. Nội tại tăng chỉ số thường trực không phát hiệu ứng lặp. Liên kích/phản công có nhịp tấn công riêng.
- Số sát thương, ánh trúng đòn và rung khung cùng nhịp. Đòn mất HP mới rung/chớp đỏ; khiên chặn hoàn toàn lóe xanh dương; né chỉ báo Né. Hồi HP lóe xanh lá, hồi MP màu tím.
- Đòn nhiều hit dùng nhịp riêng và lệch vị trí số để dễ đọc. Màu sắc theo nguyên tố, hình hiệu ứng theo damageType, độc lập với chỉ số scaling.

## Phạm vi

- Đơn mục tiêu: vệt chém vật lí hoặc vụ nổ phép nhỏ tại người thực sự trúng đòn, gồm cả người che chắn.
- AoE: một vệt quét/vụ nổ giữa đội hình, các mục tiêu phản ứng cùng nhịp. Nhiều hit chỉ phát hiệu ứng lớn một lần, sau đó nhịp nhỏ ở mục tiêu.
- Mục tiêu chính + lan: mục tiêu chính có hit lớn hơn.
- Ngẫu nhiên nhiều đòn: từng mục tiêu được engine chọn có hiệu ứng theo thứ tự, không phát hiệu ứng AoE.
- Chiêu có presentation `cosmic_*` hoặc `academic_*` giữ VFX riêng; vẫn có chuyển động nguồn và phản hồi HP/khiên/số, không chồng thêm glyph mặc định.
- Độc/sát thương định kỳ không tạo ra hoạt ảnh thi triển hoặc vụ nổ giả.

## Giới hạn và tính ổn định

Event key dùng WeakMap trên đối tượng sự kiện gốc, ổn định qua các lần publish khi UI/phase thay đổi. Không phát lại sự kiện đã xem khi quay về route combat. Lịch sử trình bày giữ tối đa hai session, 256 key gần nhất; đồng thời tối đa 64 lớp phản hồi và 128 frame mỗi batch.

VFX là SVG nhẹ được portal trực tiếp vào khung hoặc đội hình, nên đi cùng vị trí khung khi cuộn/resize. Tất cả pointer-events đều tắt. Khi đổi trận, rời route, chuyển tab nền hoặc bật giảm chuyển động, hủy timer/WAAPI còn lại. Không có vòng lặp hạt chạy từng frame.

Giảm chuyển động bỏ di chuyển, rung, phóng to và nhịp chờ; giữ thông báo ngắn tĩnh và số. Các nhãn mục tiêu/viền cam, viền khiên và tương tác chuột/tay cầm hiện tại vẫn hoạt động.

## Bản sắc VFX của Thuật Sư

Thuật Sư được ưu tiên VFX đặc trưng cho cơ chế, không chỉ glyph phép mặc định. VFX có thể chiếm một phần bàn đấu PvE, hiện tại chủ sở hữu, hoặc chỉ tồn tại trong lần thi triển. Sandra dùng sách lệnh/dấu phong ấn tạm thời; không cần thêm background hoặc mode. Trong Arena mọi combatMode vẫn hiển thị cục bộ, không để scene của hai phe ghi đè nhau.

Đây là quy tắc thiết kế nội dung, không phải điều kiện `roleGroup === sorcerer` tự bật overlay. Mỗi nguồn phải có presentation/lifecycle rõ ràng, đúng mục tiêu, cleanup, reduced motion và không can thiệp simulation.

## Sân Khấu Rực Đèn của Robina

Sân khấu PvE dùng nền Nhà hát Thủ đô, rèm nhung, hai đèn đổi màu chậm và hai hàng khán giả ở chân màn hình. Rèm mở rồi đèn sáng, sau đó gậy cổ vũ bắt đầu phát sáng. Khi Robina rời dạng hoặc gục, đèn mờ trước, rồi tới gậy cổ vũ và cuối cùng là rèm cùng sân khấu. Lớp nền không chặn tương tác và tự dọn sau 1,46 giây. Giảm chuyển động hiển thị cảnh tĩnh và gỡ ngay khi dạng kết thúc.

Nền và BGM `robina_song` dùng trình chọn cảnh PvE. Bộ điều khiển nhạc tiếp tục phát BGM trận khi Robina rời dạng. Hoạt ảnh kết màn chạy song song với lượt kế tiếp. Arena dùng nhãn dạng trong ô nhân vật như thường lệ.

## Điểm mở rộng

`src/ui/combat-timeline.js` là bộ lập lịch thuần; `src/components/combat-effects.tsx` dựng VFX chung; `src/app/combat.css` chứa style. Skill mới dùng bộ mặc định từ target/effects/element; chỉ cần `presentation` riêng khi có hoạt ảnh đặc thù. Mọi sự kiện native mới có thể phát `passive` với sourceId và label, tránh phát theo thay đổi chỉ số suy đoán.
