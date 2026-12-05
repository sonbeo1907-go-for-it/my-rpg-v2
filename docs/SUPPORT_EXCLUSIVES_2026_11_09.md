# Trấn Phái hỗ trợ — Amelia, Minerva, Amaryllis (09/11/2026)

## Amelia — Gương Băng Hộ Giá

`amelia.mirror`, mở bằng 10 Bản Thiết Kế.

- **Màn Khiên Tập Thể:** khi bất kỳ thành viên còn sống nào của đội có Khiên, toàn đội giảm **20% sát thương nhận vào**.
- **Liên Kích 140%:** `amelia.echo` dùng hệ số **1,4 MAG** thay vì 0,65.
- **Xóa Một Buff:** mỗi mục tiêu trúng liên kích bị xóa **1 buff có lợi** sau khi đòn gây sát thương HP hoặc Khiên.
- Không đổi kỹ năng chủ động; hiệu ứng giảm sát thương chỉ còn khi Amelia còn sống và đội còn ít nhất một Khiên.

## Minerva — Rừng Lặng Bảo Hộ

`minerva.silent_forest`, mở bằng 10 Bản Thiết Kế.

- Tại **Kĩ Năng Cấp Độ 1**, sau khi dùng **Hộ Ấn Rừng Lặng**, tạo Khiên toàn đội bằng **120% MAG**.
- Lượng Khiên tăng theo **Rank của Hộ Ấn Rừng Lặng**; kỹ năng này được chuyển sang dạng tăng Rank chỉ phục vụ lượng Khiên Trấn, không thêm hiệu ứng nền khác.
- Khiên tạo sau khi Hộ Ấn được áp; Khiên mạnh hơn đang có không bị thay bằng Khiên yếu hơn.

## Amaryllis — Đèn Dầu Phục Sinh

`amaryllis.litany_lamp`, mở bằng 10 Bản Thiết Kế.

- **Kinh Cầu sẵn sàng từ đầu trận** khi Trấn được trang bị từ đầu; sau khi dùng vẫn hồi chiêu 10 vòng.
- Tại **Kĩ Năng Cấp Độ 1**, sau khi dùng Kinh Cầu, tạo Khiên toàn đội bằng **350% MAG**; lượng Khiên tăng theo Rank của Kinh Cầu.
- Khiên tạo sau hồi sinh, không cấp thêm Lượt Thêm.

## Balance Patch — Kinh Cầu Hồi Sinh

- Chuyển sang `growthProfile: output_buff_mp`, **chỉ tăng Rank để giảm MP**.
- **Tối đa Rank 5**, không mở mastery; hồi chiêu vẫn **10 vòng**, `initialCooldown: 6` khi không có Trấn.
- MP rank 1 = 20; rank 5 giảm theo hệ số output MP hiện hành.

## Kiểm chứng

`test/ardelia-exclusives.test.js`: giảm sát thương đội có Khiên, liên kích 140%, xóa buff, Khiên 120% MAG của Minerva và tăng theo Rank, Kinh Cầu sẵn sàng + Khiên 350% MAG + MP giảm theo Rank. `test/amaryllis.test.js` kiểm tra trần Rank 5 và cooldown không đổi.

## Hiển thị trong UI

Khi Trấn được trang bị, mô tả kỹ năng của **Hộ Ấn Rừng Lặng** và **Kinh Cầu Hồi Sinh** hiển thị **số Khiên thực tế** theo Rank hiện tại của kỹ năng, dùng cùng công thức với handler khi cast: `round(stat × ratio × rankFactor)`. Các mốc 120%/350% trong mô tả Trấn là giá trị tại **Kĩ Năng Cấp Độ 1**. Ví dụ Minerva Rank 1 = 34 Khiên, Rank 5 = 49 Khiên; Amaryllis Rank 1 = 140 Khiên, Rank 5 = 205 Khiên với MAG nền tương ứng.

## Chloe, Roland, Lionel và Karin · 05/12/2026

Bốn công thức mở bằng 10 Bản Thiết Kế mỗi Trấn Phái, sau đó chế tạo với chi phí Trấn hiện hành.

- **Bao Vuốt Nhung — Chloe.** Mèo Vờn Chuột giảm 20% ATK/MAG trong 2 lượt chính của địch, dùng cùng trạng thái và làm mới như nội tại gốc. Chăm Chút Bằng Chân Mèo cấp Nhịp Chân Mèo trong 2 lượt chính. Tỷ lệ Bạo Kích lấy cao nhất giữa ATK, MAG và các nguồn Bạo Kích theo chỉ số đang có. Tại 150 chỉ số căn bản, nguồn này đạt 100% trước các điều chỉnh tỷ lệ khác.
- **Gậy Lệnh Hai Cánh — Roland.** Quân Lệnh Song Hành còn 27 MP và hồi chiêu 3 vòng. Hai đồng đội ở ô kề nhận 25% khuếch đại cho 2 hành động gây sát thương trực tiếp. Quy tắc nối vòng đội hình, chỉ lấy khuếch đại lớn nhất và tiêu số lần theo hành động giữ nguyên.
- **Còi Lệnh Tiên Phong — Lionel.** Tiến Lên Một Lần Nữa! còn 18 MP và hồi chiêu 2 vòng. Trong Vòng Chính, đánh dấu người được cấp Lượt Thêm, kể cả người đã có lượt chờ. Khi họ bắt đầu Lượt Thêm và sống qua sát thương định kỳ đầu lượt, trừ 3 khỏi mọi hồi chiêu đang chạy, sàn 0. Mốc này xảy ra trước kiểm tra Choáng. Dùng Tiến Lên Một Lần Nữa! trong Vòng Phụ vẫn áp dụng Hội Tâm theo luật cũ, không tạo quyền giảm hồi chiêu mới. Quyền giảm dùng một lần, được lưu cùng snapshot trận và xóa khi sang vòng nếu chưa dùng.
- **Huyết Ngọc Cuồng Đao — Karin.** Mỗi 1% HP thiếu hiện tại cộng 1 điểm phần trăm tỷ lệ Bạo Kích và 2 điểm phần trăm sát thương Bạo Kích. Dùng chung giới hạn tỷ lệ và hệ số sát thương Bạo Kích 200%. Huyết Thệ Cuồng Đao trả HP/MP như thường rồi cấp một Lượt Thêm cho Karin. Mỗi người nhận tối đa một quyền Lượt Thêm mỗi vòng.
