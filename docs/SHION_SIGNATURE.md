# Trấn Shion — Song Kiếm Giao Ước

29/11/2026. Mở công thức bằng 10 Bản Thiết Kế tại Shop, theo giá chế tạo/tái rèn Trấn chung. Không tặng hoặc tự trang bị cho save cũ.

Hiệu Lệnh — Song Kiếm Đồng Hành: nhân MP cuối theo luật chung với0,5 (gốc28 →14, làm tròn lên sau các giảm MP khác). Không đổi Rank/CD/tài nguyên/quyền Lượt Thêm. Khi thi triển, cấp Song Kiếm Giao Ước cho Shion và đúng đồng đội Hồn Kiếm còn sống ở ô nhỏ nhất, cùng quy tắc chọn của Lượt Thêm. Không có đồng đội hợp lệ: chỉ Shion nhận. Không cho người ngoài Hồn Kiếm thay thế. Không đổi sang chọn tay.

Buff duy nhất gồm +20% tỷ lệ Bạo Kích và +40% khuếch đại sát thương mang Hồn Kiếm,3 hành động gây sát thương trực tiếp của từng người. Mỗi kỹ năng, đánh thường, Liên kích/phản công nhiều hit hoặc nhiều địch chỉ tiêu1 lần. Không mang Hồn Kiếm vẫn tiêu và chỉ hưởng Crit; đòn có Nguyệt vẫn không Crit theo luật chung, nhưng nếu đồng thời mang Hồn Kiếm vẫn nhận amp. Né hết, hỗ trợ, Phòng thủ, DoT và lượt bị Choáng không tiêu. Main/Extra cùng tiêu theo hành động, không theo vòng.

Amp so với mọi buff amp đủ điều kiện và chỉ lấy mức cao nhất; buff yếu vẫn tiêu charge. Crit cộng với nguồn tỷ lệ khác, cap100%. Buff có thể bị Phong Ấn chặn hoặc bị xóa, hai người độc lập; dùng lại refresh3, không cộng dồn. Buff mới không tiêu trong chiêu hỗ trợ cấp nó. Snapshot giữ số charge, trận mới không giữ. Qua phòng tuân cleanup chung, không có carry riêng. Khi gục, tồn lưu/xóa theo contract hồi sinh chung.

Adapter chung: skill_mp_multiplier; skill_extra_effects hỗ trợ selectAlly cùng selector engine và status persistent không cần duration giả. elementDamageBonus định nghĩa amp có điều kiện nguyên tố, xét mọi hệ trên cùng hit; không hardcode Shion. criticalChanceBonus có thể đi cùng damageUses.

Kiểm thử: test/shion-signature.test.js; gồm nguồn công thức, MP, chọn phe/ô, không có người hợp lệ, Crit/amp,3charges, nhiều hit/AoE, Extra, Choáng, forecast, snapshot và Arena mirror.
