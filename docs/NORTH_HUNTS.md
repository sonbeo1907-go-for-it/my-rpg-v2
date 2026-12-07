# Thảo Phạt Phương Bắc — hai nhiệm vụ mở đầu

Quy tắc: north_ke_01 yêu cầu đã thắng Yamata no Orochi (east_ke_08); north_ke_02 yêu cầu cả Orochi và north_ke_01. Cả hai cố định Lv50, chỉ số nguồn Lv1, đường HP Boss cho toàn encounter. Không cho hạ cấp bằng tùy chọn enemyLevel hoặc độ khó thông thường.

1. Qua Đèo, Về Phía Đèn Xa: ba tên cướp đường, sau đó Hagen. Không có điểm yếu Nguyệt.
2. Đêm Không Yên Dưới Mái Trọ: ba bóng đen, sau đó Kẻ Gõ Cửa Sau Nửa Đêm. Mọi quái màn này nhận ×0,70 sát thương thường, ×1,10 sát thương hiệu ứng. Đây là hệ số nhận sát thương sau phòng thủ, trước Crit/cap; độc lập vật lí/phép, áp cả periodic. Không phải Oán Hận, không tự đánh vào Max HP.

Hai boss có hai phase, một hành động mỗi lượt chính. Đòn diện rộng mạnh có windup báo trước một lượt; cooldown dùng cơ chế boss hiện có. Chuyển phase không hồi MP đội. Cùng luồng story-wave Phương Đông: giữ actor/HP/MP/khiên/status/CD/mode giữa đợt, chỉ thưởng cuối chuỗi; rút hoặc thua không mở khóa. Nhiệm vụ riêng không lọt pool Mỏ Vàng/Hiểm Nguy/Phá Giới.

KE2 mở Song Nguyệt Đồng Tâm, Nguyệt Ước Chung Lòng và cảnh nền Thị Trấn Dưới Tuyết trong Hồ Sơ → Nơi dừng chân. Nhạc nền dùng /bgm/bgm_snow_town.mp3 có sẵn; màn leo núi dùng nhóm drageshelmfjall (bt1/bt2), màn quán trọ dùng drageshelmfjall_boss (boss_drageshelmfjall.mp3). SVG nguyên gốc có mái nhà phủ tuyết, ánh đèn ấm, cực quang; không có người. Giữ nguyên namespace và định dạng save.

Cấu hình playtest: Lv50, boss Hagen HP nguồn 2550/ATK58, quái quán trọ HP3150/ATK60/MAG54; phase hai ×1,20 sát thương. Đây là vùng sau Orochi: không tái dùng chỉ số cướp sơ cấp. Cần tiếp tục ghi nhận độ dài trận và tỷ lệ thắng thực tế; không đồng nhất Lv thấp hơn với dễ hơn khi encounter có kit và HP nguồn riêng.

## Hội Thợ Săn Drageshelmfjall

Thắng **Lời Thề Dưới Gió Bắc** sau KE2 với Arthur trong đội để mở năm nhiệm vụ Lv50. Năm lần thắng đầu ghi nhận riêng và có thể lấy theo bất kỳ thứ tự nào. Clara gặp nhóm trong phần dẫn truyện. Kết nạp được ghi bằng lần thắng đầu và đoạn kết, không cấp nhân vật. Nhiệm vụ nhiều đợt dùng luồng giữ trạng thái của Phương Đông. Nhiệm vụ đơn có thể kết thúc bằng điều kiện đầu hàng của Đội Phó Viễn Chinh. Sau khi nhận thưởng lần đầu KE3, có thể đánh lại với bất kỳ đội hình hợp lệ nào.

- KE3 và năm hợp đồng dùng lại hệ số công kích ban đầu. Đánh thường dùng hệ số 100%. Độ khó đến từ đòn báo trước và cơ chế từng màn.
- Sói Bắc Phong có 19.998 HP. Tỷ lệ Bạo Kích về 0 riêng hit nhắm Sói. Từ 50% HP, đòn quét báo trước một vòng, dùng 95% ATK. ATK Lv50 là 88, không nhân sát thương ở phase hai.
- Cần Cẩu có 12.501 HP và 64 ATK. Ba hit trực tiếp Lôi gây mất HP/khiên liên tiếp đặt Chập Mạch −25% ATK cho hai lượt chính của máy; mỗi hit thật được tính, hit hụt bị bỏ qua, hit gây sát thương thuộc hệ khác xóa chuỗi. Làm mới thời hạn, không cộng tầng ATK; choáng lượt chính vẫn tick và Vòng Phụ không tick. Trạng thái bắt đầu lại khi tạo boss mới. Móc Sắt Vung Ngang dùng 95% ATK, đòn quét dùng 85% ATK và báo trước một vòng. Áp 60% cho phần khiên thực nhận, 150% cho phần sức đánh còn lại vào HP. Ví dụ, sát thương sau phòng thủ 120 gặp khiên 30 sẽ làm vỡ khiên và gây 105 HP.
- Bốn Vong Hồn có lần lượt khoảng 1.700/2.100/2.500/3.000 HP. Hệ số đòn đơn cao nhất 105% ATK; Lão Binh quét 90% ATK sau báo trước. Chúng giữ đúng đồng hồ Oán Hận của Vong Hồn thường.
- Geogre có 9.000 HP, 58 ATK ở Lv50. Oán Hận tính vòng kích hoạt và vòng kế tiếp, hết cuối vòng chung sau các hiệu ứng cuối vòng. Chốt HP tối đa khi vào mỗi đợt Oán Hận. Khi trở lại, lấy 20% mốc lúc vào, làm tròn xuống và cộng vào HP tối đa còn lại. Tổng tối đa là 150% HP ban đầu (13.500 ở Lv50), sau đó hồi đầy theo trần mới. Nếu HP tối đa về 0 trước khi hết Oán Hận, trận kết thúc ngay. Đòn Nguyệt nhân 0,8 và phần vào HP tối đa nhân tiếp 0,5. Trong Oán Hận, sát thương thường chịu thêm 20 điểm phần trăm giảm bên cạnh 30% của trạng thái. Cả phe đối phương mất khả năng Bạo Kích trong trạng thái này.
- Khi ở Oán Hận và phe người chơi chưa có Chúc Phúc, Geogre cộng 50% ATK và có bốn kỹ năng riêng. Đầu Vòng Chính, sau hiệu ứng đầu vòng và giảm hồi chiêu, chọn và báo trước một chiêu Oán Hận. Geogre dùng đúng chiêu đó trong lượt của ông ở cùng vòng. Vào Oán Hận giữa vòng thì bắt đầu lên lịch từ vòng kế tiếp. Nếu đối phương gọi Chúc Phúc trước lượt Geogre, chiêu được thay bằng đòn thường. Hồi Chuông tối đa một lần mỗi đợt và chỉ Choáng một lượt chính. Đổi Ca giảm 1 CD phe Geogre, bỏ qua Hồi Chuông và chính nó. Kích Gác Mộ đạt 98% ATK. Hai đòn phụ gây sát thương diện rộng dùng 45% và 50% ATK.
- Các trạng thái riêng nằm trên actor và được clone cho forecast. Không đổi save. Chúc Phúc cùng phe người chơi được kiểm tra trực tiếp lúc tính sức đánh hoặc kiểm tra quyền dùng. Phần thưởng ghi sau lần thắng kết thúc, dùng cùng biên nhận hiện có.

[KE5 và ba hợp đồng tuần tra](NORTH_KE5.md) mở sau khi hoàn thành cả năm màn phụ của KE4.

### Công thức Gear IV từ KE-3

Hoàn thành Lời Thề Dưới Gió Bắc mở 31 công thức tại Thợ Rèn. Hồ sơ đã thắng KE3 có thể rèn ngay. 28 công thức ban đầu vẫn tốn 3.200 Vụn Prisma, 18.000 Coin và một Gear III mỗi món. Bình Sinh Lực, Huy Hiệu Đồng Thuẫn và Vòng Trăng Hồi Âm tốn 2.400 Vụn Prisma, 12.000 Coin và một Gear III mỗi món.

- Trâm Lửa Bếp cộng 25% HP. Đầu Vòng Chính, cả phe nhận lượng hồi từ người mang cho số HP hồi cao nhất. Hồi chiêu 1 vòng.
- Lưỡi Gươm Bọc Sương cộng 15% ATK/MAG, nâng thành 30% khi có khiên. Nanh Sói Lì Đòn và Mảnh Sương Tĩnh Lặng đổi 50 điểm phần trăm tỷ lệ Bạo Kích lấy 16 ATK hoặc MAG căn bản.
- Bốn Ấn Khiên cấp buff 30% DEF, RES, ATK hoặc MAG trước khi kỹ năng tạo khiên tính chỉ số. Buff có thời hạn 3 lượt chính và dùng lại làm mới. Có thể đeo các Ấn Khiên khác nhau để lấy buff khác nhau, còn hệ số khiên của dòng ấn chỉ tính +30% một lần.
- Giáp Gác Cổng Linh Kiếm cộng 25% DEF/RES. Mỗi khi người mang tạo Hồn Kiếm, kể cả khi tràn trần tài nguyên, nhận Khiêu Khích và tăng mức cộng thành 50% trong 3 lượt chính. Giếng Hồn Kiếm giữ điều kiện tạo trực tiếp bằng kỹ năng, nay hồi 6% MP.
- Nanh và Ngọc Bạo Kích có biến thể ATK hoặc MAG căn bản +5 cho Thường, Hỏa, Thủy, Thổ, Phong, Lôi, Quang, Ám và Hồn Kiếm. Mỗi món khớp một nguyên tố của hit cộng 20 điểm phần trăm sát thương Bạo Kích. Tổng sát thương Bạo Kích vẫn chặn ở 200%.
- Đồng Xu Gió Bắc cấp +5 ATK/MAG căn bản. Đánh thường hoặc kỹ năng chủ động gây sát thương lên HP hoặc khiên của địch sẽ tung một lần cho phe mỗi vòng. Ưu tiên địch chính còn sống, rồi tới địch đầu tiên còn sống đã trúng. Kết quả 45% xóa 1 buff, 45% giảm ATK/MAG 20% trong 2 lượt chính, 10% cả hai. Vòng Phụ dùng chung lượt kích với Vòng Chính.

### Kiểm thử sát thương Lv50

Đội thử gồm Arthur, Iris, Elaine và Garrek Lv50, chưa có trang bị hoặc điểm phân bổ. HP thấp nhất là 135. Các số dưới đây là HP mất cao nhất trên một thành viên sau từng chiêu, ở ba mức Khiên.

| Kỹ năng | 0 Khiên | 50 Khiên | 60 Khiên |
| --- | ---: | ---: | ---: |
| Bão Trắng Tràn Đèo | 77 | 27 | 17 |
| Quét Dầm Thép trước Chập Mạch | 70 | 0 | 0 |
| Kích Gác Mộ với +50% ATK | 74 | 24 | 14 |
| Đêm Đè Vai với +50% ATK | 36 | 0 | 0 |

Các lượt trở lại của Geogre cho trần 10.800, 12.960 và 13.500 khi không bào HP tối đa trong Oán Hận. Mỗi lần đều hồi đầy theo trần mới.


## Trại Viễn Chinh

KE4 mở sau KE3 và dùng đường HP v2 ở Lv55. Xem [Dưới Vệt Sao Đỏ và năm hợp đồng](NORTH_KE4_EXPEDITION.md).
