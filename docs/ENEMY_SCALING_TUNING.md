# Đường HP cho nội dung mới

Màn đã phát hành dùng đường HP cũ. Màn mới khai báo `hpScalingVersion: 2` trên Encounter để dùng đường thử nghiệm dưới đây. Mốc nền vẫn là Lv1. `hpScalingProfile` hoặc nhóm phần thưởng chọn đường Thường, Boss hay Siêu Trùm cho cả trận. Trận đánh, trinh sát và Bách Quái đọc cùng cấu hình.

## Mốc thử nghiệm

Đến Lv50, hai phiên bản cho cùng HP. Ở Lv51–60, đường mới tăng HP quái thường 3,5% mỗi cấp, Boss 4,5% và Siêu Trùm 4%. Siêu Trùm tăng 4,5% ở Lv61–80 và 5% ở Lv81–90. Trên Lv60, cấu hình hiện chỉ có đường Siêu Trùm. ATK, MAG, DEF, RES, MP và SPD tiếp tục dùng công thức chung hiện hành.

| Lv | Thường cũ → mới | Boss cũ → mới | Siêu Trùm cũ → mới |
| --- | ---: | ---: | ---: |
| 50 | ×2,75 → ×2,75 | ×5,16 → ×5,16 | ×2,07 → ×2,07 |
| 55 | ×3,11 → ×3,26 | ×5,84 → ×6,44 | ×2,35 → ×2,52 |
| 60 | — → ×3,88 | — → ×8,02 | ×2,65 → ×3,07 |
| 70 | — | — | ×3,40 → ×4,77 |
| 80 | — | — | ×4,35 → ×7,40 |
| 90 | — | — | ×5,85 → ×12,06 |

Lv60 cấp thêm 10 điểm để phân bổ vào các chỉ số còn chỗ nhưng giữ trần ATK/MAG ở mức Lv50. Vì vậy bước tăng HP đầu tiên của Siêu Trùm ở Lv60 được chọn ở khoảng +16% so với đường cũ. Các mốc 70–90 dành cho chênh lệch build và đội hình lớn hơn. Với mẫu có 1.000 HP gốc và chưa cộng điều kiện, Siêu Trùm Lv90 lên 12.061 HP theo đường mới. Số liệu là phép đo đường cong trên cùng mẫu; mỗi màn mới vẫn cần đo số vòng thực tế với đội ở mức đầu tư dự kiến.

Nhiệm vụ mới cấp cố định có thể dùng `enemyLevel: 60` cùng `fixedEnemyLevel: 60`. Tách mẫu HP gốc, cơ chế hồi sinh hoặc hồi máu, và hệ số tùy chọn để đánh giá lượng HP thực tế qua cả trận. Chưa có màn đã phát hành chuyển sang luật mới.

# Tune mới — 01/11/2026

Đây là cấu hình hiện hành theo bảng designer và xác nhận **Lv1 áp dụng toàn bộ**. Nó thay curve Boss4%/7%, mục tiêu2,25/1,5 và các ngoại lệ mốc Lv25/Lv60 cũ. Bản chụp Google Doc cũ vẫn được giữ để truy vết, không còn là thông số hiện hành.

### Enemy & Encounter Scaling — tune 01/11/2026

Quyết định mới của designer thay các mốc tham chiếu cũ: toàn bộ template và encounter hiện hành dùng referenceLevel=1, bao gồm quái thường, truyện và siêu trùm. Giữ nguyên bảy stats gốc; chúng nay là chỉ số ở Lv1. Không còn ngoại lệ referenceLevel=60 cho Alice/Miraebolis hoặc ref15 cho Phi long Lôi.

HP chọn profile theo Encounter: rewardTier normal/boss/super → normal/boss/superboss; encounter.hpScalingProfile có thể ghi đè. Không phân loại Enemy thành Normal/Elite/Boss. Truy Nã dùng Boss, Hắc ảnh Arthur dùng Superboss như đã chốt.

| Chỉ số | Bước tăng |
| --- | --- |
| HP Normal | 1,8% đến Lv30; 2,5% từ bước 30→31; hỗ trợ đến Lv50 |
| HP Boss | 3% đến Lv30; 4% từ bước 30→31; hỗ trợ đến Lv50 |
| HP Superboss | 1,5% đến Lv50; 2,5% ở Lv51–80; 3% ở Lv81–90 |
| ATK/MAG | Đạt ×2 ở Lv50; trọng số tăng trưởng gấp đôi từ bước 30→31 |
| DEF/RES | Đạt ×1,25 ở Lv50; trọng số tăng trưởng gấp đôi từ bước 30→31 |

ATK/MAG và DEF/RES dùng F(L)=T^(w(L)/69), với L tạm giới hạn ở50, w(L)=min(L,30)−1+2×max(0,L−30). 69=29+2×20. T=2 hoặc1,25. Mỗi bước trước Lv31 tăng khoảng 1,009624%/0,323920%; từ Lv31 tăng khoảng 2,029441%/0,648889%. F(1)=1, F(50)=T chính xác. Trên Lv50 giữ hệ số Lv50, gắn pendingSuperLevelBalance; chưa mở Super Level.

MP/SPD giữ đường tăng cũ 1+growth×(L−1), growth 1%/0,15%; nay cũng chuẩn hóa từ Lv1. Các trường enemyGrowth cũ khác và milestones được giữ cho tương thích dữ liệu, không cộng vào curve mới.

Chỉ số cuối = round(templateStat × F(level)/F(referenceLevel) × explicitMultiplier), chỉ làm tròn một lần. HP có thể cấu hình hpReferenceLevel riêng nhưng nội dung hiện hành đều là1. Không scale trên actor đã scale. Validator chặn curve/level/reference sai; Normal/Boss không tự kéo dài quá50.

Giáo Sĩ Lv45: HP4.753 thay cho9.637 ở bản Boss4%/7%. Alice/Miraebolis Lv60 vẫn HP6.372/9.558; các chỉ số khác nay tăng từ Lv1 (ATK/MAG×2, DEF/RES×1,25; MP/SPD theo curve cũ).

Mỏ Vàng/Hiểm Nguy giữ Lv15/30/45, HP/ATK/MAG override=1 và hệ số MP cũ, không chồng hệ số cũ. Rèn Luyện/Phá Giới, số wave, quota, phần thưởng, EXP và carry-over không đổi. Truy Nã trở về giữ boss và độ khó. Preview/trinh sát/combat dùng cùng hàm và context.

Chi tiết công thức: [ENEMY_SCALING_TUNING.md](ENEMY_SCALING_TUNING.md). Báo cáo [ENCOUNTER_SCALING_PLAYTEST.md](ENCOUNTER_SCALING_PLAYTEST.md) chỉ là smoke test tự động; không khẳng định cân bằng cuối.


Nguồn cấu hình: data/progressionRules.json. Điểm chuyển/trọng số cho ATK/MAG và DEF/RES là accelerateAfterLevel=30, lateGrowthWeight=2; designer có thể tune riêng từng nhóm. Curve HP vẫn cấu hình theo Encounter, không thêm phân loại Enemy.

Đợt tune curve không tự sửa raw stats; các bản balance riêng có thể đổi dữ liệu nhân vật/quái. Đợt hiệu chỉnh tháng 11 giữ nguyên save v7, hệ số kỹ năng, né, khiên, trang bị, phân bổ và phần thưởng.
