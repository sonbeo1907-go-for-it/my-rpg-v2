# Ba trang bị Nguyệt từ Protomut

Chốt ngày29/11/2026 theo yêu cầu người dùng. Mở cả ba công thức khi **chiến thắng Protomut từ12 điểm**, dùng imprisonedLedger.best.imprisoned_protomut. Chọn12 điểm nhưng chưa thắng, chỉ có first-clear, kỷ lục Khúc Ca hoặc tiến độ thưởng tuần đều không thay thế điều kiện này. Công thức mở vĩnh viễn, không mất khi qua tuần.

| Trang bị | Chỉ số người mặc | Hiệu ứng |
| --- | --- | --- |
| Bình Nguyệt Lộ | HP+12%; thành+18% khi có Chúc Phúc cùng phe | Đầu vòng chung, khi Chúc Phúc đang tồn tại: hồi8% MP tối đa động cho mọi đồng đội còn sống |
| Ấn Nguyệt Hộ Mệnh | ATK/MAG+15% | Khi có Chúc Phúc cùng phe: toàn đội giảm15% sát thương nhận vào |
| Chuông Nguyện Trăng | ATK/MAG+20% | Chúc Phúc cùng phe gây thêm20% sát thương, cả xung tự động và Liên kích theo hiệu lệnh |

Cả ba dùng chi phí Cấp IV hiệu ứng phổ thông hiện hành:2400 Vụn Prisma,12000 Coin,1 gearT3. Hiệu ứng cùng loại không cộng dồn giữa những người mang; ba loại khác nhau vẫn dùng cùng lúc. Mọi người mang đều giữ chỉ số riêng. Giữ luật có sẵn: một nhân vật không trang bị hai gear cùng nhóm hiệu ứng.

## Vòng đời và tính toán

- Hồi MP chạy ở startRound, dùng chung một biên nhận theo phe/nhóm/vòng; không chạy khi vừa gọi Chúc Phúc giữa vòng, không lặp ở Lượt Thêm. Người mặc bị Choáng vẫn cấp hiệu ứng; người mặc đã gục không cấp. MP dùng trần động, làm tròn lên và chặn ở trần. Người đã gục không nhận hồi.
- Chỉ xét Chúc Phúc cùng phe, hỗ trợ cả bốn loại đã triển khai. Chúc Phúc tồn tại sau khi người cấp quyền gục vẫn được hưởng nếu còn người mang gear sống. Không có Chúc Phúc hoặc mọi người mang đều gục: hào quang ngừng.
- HP+18% của Bình là1,5 lần **phần cộng12%**, không phải nhân cả HP với1,5. Dùng mốc HP đã chuẩn bị và phần cộng6% gốc riêng; đồng bộ nhiều lần không cộng tiếp. Tăng trần không tự hồi HP; mất hiệu ứng chỉ chặn HP đang có về trần mới. Buff HP khác dùng đường tính sức chứa hiện hành.
- Giảm15% áp dụng cho đòn trực tiếp vào HP/khiên và DoT; đòn trực tiếp cộng với các nguồn giảm thông thường, giữ trần75% chung. Không ảnh hưởng chi phí HP hoặc mất trần HP do thay đổi sức chứa.
- Chuông là hệ số gear riêng×1,2 cho nguồn actorKind=moonlight. Không tăng đòn cá nhân mang Nguyệt, phản ứng riêng của Noelle hoặc damage do Luna tự gây. Giữ nguyên người ra lệnh và attribution của Chúc Phúc, không nhân thêm theo từng người mang.
- Forecast sửa bản sao; qua wave/phòng giữ baselineHP đã chuẩn bị. Phòng mới bắt đầu vòng chung kế tiếp theo contract Dungeon; trận độc lập khởi tạo lại hào quang và biên nhận vòng. Không thêm field save mới.

## Kiểm chứng

test/protomut-lunar-gear.test.js kiểm tra mở công thức, rèn/save roundtrip, chỉ số mọi người mang,HP12→18→12 không trôi, buffMaxHP, hồiMP qua Vòng Chính/Phụ/Choáng, guard trực tiếp/DoT, pulse/hiệu lệnh, nguồn gục, khác phe, PvP, forecast và Dungeon carry. Hồi quy liên quan: Luna, gearT4, Phương Bắc, Protomut và toàn bộ engine. UI dùng link nguồn công thức trỏ đúng trang Protomut, hiển thị mốc12 trong bảng thưởng.

### Nghiệm thu 30/11/2026

- Toàn bộ engine: **2.286/2.286** kiểm thử qua, gồm 16 ca mới cho ba gear.
- Typecheck và validate dữ liệu: qua.
- UI production: **2/2** ca qua; đã xem ảnh desktop 1440 px và mobile 390 px. Kiểm tra khóa ở 11 điểm, mở ở 12 điểm, link nguồn Protomut, xác nhận rèn và kết quả rèn.
- Không chỉnh save thật hoặc đổi phần thưởng Original Prisma hằng tuần.
