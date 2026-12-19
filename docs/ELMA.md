# Elma · Pháp Sư Mạch Sét

Elma là DPS ma pháp hệ Lôi của Học viện Ma pháp. Có thể nhận cô từ Chiêu Mộ Nhân Vật hoặc đổi Vé Chiêu Mộ khi chưa sở hữu. Cô chưa có suất tăng cơ hội riêng trong lịch và không thuộc Chiêu Mộ Cơ Bản.

| HP | MP | ATK | MAG | DEF | RES | SPD |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 150 | 120 | 10 | 32 | 16 | 20 | 18 |

## Tích điện và dồn sát thương

**Cảm Ứng Ma Lực** tăng 20% MAG thường trực. Ngoài Quá Tải, mỗi kỹ năng hoặc Liên kích của đồng đội khác gọi một đợt **Sét Cảm Ứng**. Đòn này gây 120% MAG lên toàn địch, tạo 1 Điện Tích và không tốn MP. Mỗi vòng tối đa hai đợt. Đạt trần 4 Điện Tích vẫn có thể Liên kích.

Tất cả các đòn sau gây sát thương phép Lôi lên toàn bộ kẻ địch. Hệ số trong bảng tính theo MAG ở Rank 1.

| Kỹ năng | Ngoài Quá Tải | Trong Quá Tải | MP | Hồi chiêu |
| --- | --- | --- | ---: | ---: |
| Khép Mạch Sét | 150%. Đủ 4 Điện Tích thì tiêu cả 4 sau khi đánh để vào dạng | 150%, giữ mốc hết hạn | 10 | 2 vòng |
| Phóng Điện Rạn Mạch | 100%, giảm 20% RES trong 4 lượt chính của mỗi địch | 180% | 8 | 0 |
| Cuộn Cảm Tích Điện | 100%, tạo 2 Điện Tích | 250% | 15 | 1 vòng |

**Quá Tải** kéo dài 4 vòng tính cả vòng kích hoạt. Elma nhận 28 MAG căn bản, +50% MAG, +50 điểm phần trăm sát thương Bạo Kích và khuếch đại 40% sát thương kỹ năng. Với chỉ số gốc, MAG tăng từ 38,4 lên (32 + 28) × (1 + 20% + 50%) = **102**. Hệ số Bạo Kích tăng từ 150% lên 200%. Khuếch đại kỹ năng lấy mức cao nhất cùng nhóm và loại trừ đánh thường.

Ví dụ, ở vòng 1, một kỹ năng của Senya gọi Liên kích của Yukino. Elma có thể đáp lại cả hai, sau đó dùng Cuộn Cảm Tích Điện để đạt 4 tầng. Nếu dùng Khép Mạch Sét ở vòng 2, đòn mở vẫn tính theo MAG ngoài dạng. Quá Tải kéo dài đến hết vòng 5, nên Elma có thể dùng Cuộn Cảm Tích Điện cường hóa ở vòng 3 và vòng 5.

## Quy tắc thực thi

- Chỉ kỹ năng chủ động và sự kiện Liên kích của nhân vật khác cùng phe mới được tính. Đánh thường, Phòng thủ, Phản công và Chúc Phúc tự đánh không kích hoạt. Mỗi hành động chỉ tính một lần dù trúng nhiều địch.
- Vòng Chính và Vòng Phụ dùng chung hai lần. Giới hạn tính theo vòng chiến đấu, độc lập với lượt của Elma. Lượt bị bỏ qua không tạo lần kích mới. Elma gục hoặc hết đích hợp lệ thì bỏ phản ứng đang đợi.
- Nâng Rank tăng sát thương ba kỹ năng, gồm cả biến thể. Hai dạng dùng chung Rank, chi phí và hồi chiêu theo ô. Sét Cảm Ứng giữ hệ số cố định.
- Xem [kiểm thử](../test/elma.test.js), [dữ liệu nhân vật](../data/characters.json), [kỹ năng](../data/abilities.json) và [quy tắc chuyển dạng](COMBAT_LIFECYCLE_CONTRACT.md).
