# Morskaya · Người Lặn Tìm Ký Ức

Morskaya là Hỗ Trợ Phòng Thủ hệ Thủy. Cô có mặt trong cùng nhóm nhân vật chính thức của Chiêu Mộ tăng cơ hội với Ashlyn. Người chơi có thể chiêu mộ cô trước khi tới Bellhaven. Đọc một trong hai kết thúc để mở công thức **Dây Cứu Sinh Bellhaven** tại Thợ Rèn.

| HP | MP | ATK | MAG | DEF | RES | SPD |
|---:|---:|---:|---:|---:|---:|---:|
| 280 | 180 | 7 | 8 | 22 | 24 | 18 |

## Kỹ năng ở Rank 1

| Kỹ năng | MP | Hồi chiêu | Tác dụng cho cả đội |
|---|---:|---:|---|
| Một Hơi Thở Dưới Sóng | 6 | 0 | Tạo khiên bằng 30% HP tối đa của Morskaya và cấp 1 Hộ Ấn. Khiên mạnh hơn sẵn có được giữ nguyên. |
| Nước Ròng Cuốn Đi | 40 | 1 vòng | Hồi 20% HP tối đa của Morskaya, thanh tẩy toàn bộ debuff và tăng 25% DEF, RES trong 3 vòng. |
| Nơi Ánh Sáng Chạm Đáy | 32 | 4 vòng | Tăng 50% HP tối đa trong 6 lượt chính. Hồi ngay 40% HP tối đa mới của Morskaya. Đầu mỗi lượt chính của người nhận, hồi 20% HP tối đa hiện tại của người đó trong 6 lượt. |

Ví dụ ở Rank 1, Morskaya có 280 HP tối đa sẽ lên 420 HP với chiêu 3 và hồi tối đa 168 HP cho từng người. Khi có Dây Cứu Sinh, các mốc tương ứng là 350, 525 và 210 HP. Hệ số khiên, hồi trực tiếp và buff chỉ số tăng theo nhóm Rank của game. Hồi theo lượt giữ ở 20%.

## Thời điểm và điều kiện

- **Lời Nhắn Trên Bảng Đen** hồi 8% MP tối đa của mỗi thành viên còn sống, gồm Morskaya, sau Vòng Phụ. Morskaya cần còn sống. Mỗi mục tiêu được Morskaya hồi HP, kể cả chính cô và người đang đầy HP, giảm 25% sát thương nhận vào trong 3 vòng. Hồi theo lượt cũng cấp hoặc làm mới hiệu ứng này.
- Phòng hộ và tăng DEF, RES tính cả vòng áp dụng. Tăng HP tối đa và hồi theo lượt tính riêng theo lượt chính của người nhận. Lượt Thêm không kích hồi, không trừ thời hạn. Các lượt bị khống chế dùng quy tắc đầu lượt và kết thúc lượt chung. Sát thương định kỳ được xử lý trước hồi theo lượt. Mục tiêu gục không được hồi sinh.
- Khi hết buff HP tối đa hoặc bị xóa buff, HP hiện tại được giới hạn theo trần mới. Trạng thái dùng cơ chế lưu và dọn dẹp chung của trận.
- **Dây Cứu Sinh Bellhaven** tăng 25% HP tối đa. Khi kỹ năng hồi HP chủ động thực trả từ 40 MP, mỗi mục tiêu được hồi, kể cả người đang đầy HP, nhận +48% ATK/MAG trong 3 lượt chính và khuếch đại 30% cho 2 đòn. Hồi theo lượt và Liên kích miễn phí không kích gear. Khi Enciodes giảm chi phí còn 34 MP, chiêu 2 không đủ điều kiện. Chiêu Xin Kể Thêm Một Lần của Nicole nay tốn 36 MP.
- Mở công thức khi đã đọc trang cuối của nhánh bất kỳ. Nhánh cứu được Morskaya còn thay cảnh chiêu 3. Cả hai mốc được lưu vĩnh viễn qua Viết Lại Hồi Ký, kể cả khi cứu được cô ngay lần đầu.
- Cả hai hiệu ứng xét lượng hồi còn lại sau giảm hồi phục và trả nợ Thế Chấp, trước khi giới hạn theo HP thiếu. Khi hồi máu bị chặn, bị triệt tiêu hoàn toàn hoặc chỉ dùng để trả nợ, cả hai đều không kích hoạt. Thống kê hồi HP và các hiệu ứng yêu cầu HP thực nhận vẫn chỉ tính lượng HP tăng thật.

## Hình ảnh và kiểm thử

Khung nhân vật chỉ mang bong bóng khi nguồn khiên hiện tại là Morskaya. Chiêu 2 sử dụng mặt sóng và hoa trắng cục bộ. Ở chiêu 3, trước khi đọc True Ending, kể cả sau Normal Ending, Morskaya chìm xuống biển trong bộ váy xanh và đôi bốt da. Sau True Ending, cô xuất hiện với đuôi cá xanh bạc và vây trong mờ, mỉm cười khi ngọn sóng nâng cô về phía ánh sáng. Bọt nước và hoa ở tiền cảnh mờ dần khi lướt qua gương mặt. Khi thay minh họa, căn lại tâm mắt theo tỉ lệ khung ảnh trong `diveScene` của [bellhaven-water.ts](../src/components/bellhaven-water.ts). Hỗ trợ tốc độ nhanh và tùy chọn giảm chuyển động.

- [Cảnh mặc định](../public/art/morskaya-depths.png)
- [Sau True Ending](../public/art/morskaya-shore.png)
- Chạy `node --test test/morskaya.test.js test/bellhaven.test.js test/nicole.test.js`. Kiểm tra trên bản xuất tĩnh bằng `e2e/morskaya.spec.ts` và `e2e/blair.spec.ts`.

<details>
<summary>Ghi chú mỹ thuật · Hai minh họa chiêu 3 bằng ImageGen tích hợp</summary>

### Cảnh mặc định

Bản có chân được khôi phục từ ảnh gốc rồi chỉnh nét mặt theo minh họa Morskaya sau True Ending và Ashlyn. Giữ cảnh này cho tới khi người chơi đọc kết thúc `shore`.

```text
Edit ONLY Morskaya's face and the forehead bangs framing it in image 1, keeping this square transparent RPG cut-in intact. The result must be image 1 (blue dress, two human legs, dark stockings, two brown boots, falling underwater). Do NOT add a fish tail. The purpose of this edit is consistent character design between endings.

Image 2 is Morskaya in a later scene, the exact SAME adult woman; use only her face as a model of how she should look, not her pose or costume. Image 3 is Ashlyn, the exact drawing and anime FACE STYLE reference. In image 1 the nose is too pronounced, chin too long, angle too much in profile and shadows too realistic. Replace that face with a delicate hand-drawn anime face like the two references, slightly turned towards the viewer so both eyes are visible, still gazing up and to screen left towards her upraised hand. Use the same eye proportions as image 2, big sparkling turquoise irises with carefully drawn highlights and fine warm ink lashes. Soft youthful adult oval cheeks taper to a small pointed chin, tiny suggestion of a nose with ONE tiny ink stroke, very small gently parted lips, soft blush and ivory skin with delicate cel shading exactly as in image 3. Keep a sorrowful and vulnerable expression, no smile. A few fine soft teal locks of her fringe drift across the forehead and eyebrow as in Ashlyn. Keep face legible and appealing at small size, no 3D rendering. Keep the original pose of her head and size of her head, the sea daffodil and anchor pin on the right, long flowing dark turquoise hair and braid. Do not add a crown, fire, jewelry or light source from other pictures.

Strictly preserve EVERYTHING ELSE from image 1, especially body anatomy, two human legs and boots, hands, blue sailor dress, little chalkboard and compass, silhouette, colors, highlights, bubbles, very fine linework, detail level and composition. Keep the full figure within the square canvas, toes to fingertips, transparent background with clean alpha. No environment, no text or frame.
```

### Sau True Ending

Ảnh tham chiếu là minh họa Ashlyn và bản phác họa Morskaya với đuôi cá. Câu lệnh dưới đây chỉ áp dụng cho cảnh sau True Ending.

```text
Illustrate the TRUE ENDING variant of the SECOND attached RPG game sprite. Image 1 (Ashlyn) is the mandatory ANIME FACE AND DRAWING STYLE reference. Image 2 is the exact adult character Morskaya, a Bellhaven mermaid, whose identity, clothes, tail and colors must be preserved. Draw her with the same fine delicate anime-style facial features as Ashlyn: soft pointed chin, big luminous aquamarine eyes both clearly visible under feathered bangs, tiny understated nose mark and tiny soft lips, delicate warm ink lines and subtle porcelain cel-shading. Give her a tender look of relief and the faintest smile, in three-quarter view toward the viewer as she reaches toward a shaft of golden light. No realism or 3D, keep her expressive face large and clear. 
Make a spectacular new illustration showing her caught by a luminous cresting wave and beginning to rise, in the moment after her fall into the sea. Her head and upper body float on the right and her waist and SINGLE LONG SCALED FISH TAIL sweep across the bottom to the LEFT, curving UPWARD to one huge flowing translucent forked caudal fin at the upper left, pale lilac with fine gold fin rays, with water drops suspended in the air. Show the waist-to-tail transition. NO human legs, knees, shoes or feet. Her open hand reaches up toward the light, other hand extends gracefully. Long weightless deep teal hair with silver tips, fine flowing locks and a braid, one white sea daffodil and small golden anchor pin. Preserve her pearl ivory high-necked Victorian bodice with gold sea-grass brocade, short navy sailor cape trimmed in gold, billowing white sleeves, sea glass brooch, brass compass and little black writing slate at belt. Add a brilliant translucent turquoise and blue curling wave of foamy water sweeping around and BELOW her and arcing behind her like an almost circular protective embrace, dawn light sparkling off the water, a few floating sea daffodils and tiny bubbles. Keep clear negative space around her beautiful face and tailfin. No halo, no crown, no music notes or music symbols, no fire. Keep intricate linework and fine fantasy game illustration details.
An isolated single fantasy game cutout on truly transparent alpha background. Show entire composition within frame with margin on all sides, no cropped fins, fingers or waves, no landscape or solid background. Landscape 5:4. No text.
```

</details>
