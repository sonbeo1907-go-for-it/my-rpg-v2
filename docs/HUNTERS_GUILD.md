# Hội Thợ Săn · Gilbert và Ares

Cả hai thuộc nhóm nhân vật chính thức của Chiêu Mộ tăng cơ hội và có thể xuất hiện trong đợt Hội Thợ Săn.

| Nhân vật | Hệ | Vai trò | HP | MP | ATK | MAG | DEF | RES | SPD |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| Gilbert | Hỏa | Đấu sĩ | 220 | 100 | 34 | 10 | 24 | 22 | 18 |
| Ares | Thường | DPS vật lí | 175 | 120 | 38 | 10 | 22 | 18 | 16 |

## Thành viên và trang bị

[Dữ liệu phe phái](AFFILIATIONS.md) liệt kê toàn bộ thành viên theo mã `hunter_guild`. Amelia và Yufina vẫn thuộc Học viện Ma pháp. Elise vẫn thuộc Giáo đoàn Mikaielis.

**Huy Chương Truy Săn** mở sau KE4 Phương Bắc. Mọi người mặc nhận 6 ATK và 6 MAG căn bản. Thành viên Hội Thợ Săn còn nhận 18 điểm phần trăm tỷ lệ Bạo Kích. Các nguồn tỷ lệ Bạo Kích trực tiếp từ trang bị chỉ lấy mức cao nhất.

## Gilbert

Đầu vòng, mỗi thành viên Hội Thợ Săn hồi 12% MP tối đa của mình, kể cả Gilbert. Có ít nhất ba thợ săn trong đội hình xuất chiến thì cả đội nhận thêm 10 ATK và 10 MAG căn bản. Thành viên kiêm nhiệm vẫn được tính một lần. Hội Thợ Săn Yêu Quái phương Đông là phe khác.

| Kỹ năng ở Rank 1 | MP | CD | Hiệu ứng |
|---|---:|---:|---|
| Rạch Dấu Con Mồi | 5 | 0 | Gây 200% ATK lên một địch rồi giảm 20% DEF và RES trong 3 lượt chính. |
| Chung Một Dấu Chân | 18 | 2 | Gilbert và đồng đội được chọn nhận 40% ATK và MAG trong 4 vòng. Nếu chọn thợ săn, cả hai nhận 60% và mỗi người được cấp một Lượt Thêm. |
| Tù Và Tổng Tiến Công | 15 | 2 | Gây 550% ATK lên một địch rồi khuếch đại sát thương cho từng đồng đội. Thợ săn nhận 45% cho 4 đòn, người khác nhận 30% cho 2 đòn. |

## Ares

Bạo Kích xuyên 35% DEF kể cả ngoài dạng. Trong Chiến Ý Dâng Trào, Ares khuếch đại 35% mọi sát thương và nhận thêm 35 điểm phần trăm sát thương Bạo Kích.

| Kỹ năng ở Rank 1 | MP | CD | Hiệu ứng |
|---|---:|---:|---|
| Chiến Ý Dâng Trào | 20 | 3 | Lần đầu +40% ATK trong 5 vòng. Tái kích hoạt khi còn dạng để nhận +60% trong 6 vòng rồi +90% trong 7 vòng. |
| Song Trảm | 5 | 0 | Hai nhát chéo vào một địch, mỗi nhát 180% ATK. |
| Nhất Kích Bạt Sơn | 18 | 3 | Một nhát bổ 1.200% ATK vào một địch. |

Mỗi lần tái kích hoạt thay thế mức cộng và thời hạn đang có. Nếu dùng ở vòng 1, 5 và 9 thì dạng hết ở cuối vòng 15. Nếu bỏ qua lần dùng ở vòng 5, lần tiếp theo từ vòng 6 bắt đầu lại ở tầng đầu. Nâng Rank tăng mức cộng ATK của cả ba tầng theo quy tắc kỹ năng buff.

Hoạt ảnh chém chạm mục tiêu tại 40% thời lượng. Nhất Kích Bạt Sơn khựng ở điểm va chạm rồi tỏa sóng xung kích. Rung màn hình khi đòn đánh trúng HP hoặc khiên. Tùy chọn giảm chuyển động tắt hoạt ảnh này.

[Xử lý vòng và lượt](COMBAT_LIFECYCLE_CONTRACT.md) · [Kiểm thử chiến đấu](../test/hunters-guild.test.js) · [Kiểm thử giao diện](../e2e/ares.spec.ts)
