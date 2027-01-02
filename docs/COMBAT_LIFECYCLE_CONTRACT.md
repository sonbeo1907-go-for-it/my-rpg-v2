# Hợp đồng vòng đời chiến đấu

Đối chiếu engine ngày **04/11/2026**, gồm bản sửa Cerise mất lượt vì choáng đang có trong working tree. Đây là contract cho thiết kế, triển khai và review; không phải yêu cầu refactor engine hoặc tự sửa cân bằng. Nếu code và quyết định đã duyệt khác nhau, ghi sai lệch và bổ sung kiểm chứng; không đổi mô tả để hợp thức hóa bug.

Đọc cùng [ENGINE_RULES](ENGINE_RULES.md), [EXTRA_TURNS_AND_RECRUITS](EXTRA_TURNS_AND_RECRUITS.md), [DEVELOPMENT_WORKFLOW](DEVELOPMENT_WORKFLOW.md). Tên hàm dưới đây là bản đồ source hiện tại, không phải API bảo đảm tồn tại mãi.

## 1. Đơn vị thời gian không được dùng lẫn

| Khái niệm | Nghĩa trong engine |
| --- | --- |
| Vòng | Một `battle.round`, gồm pha `main` và pha `extra` nếu có, rồi kết toán cuối vòng một lần |
| Lượt của đơn vị | Một cơ hội hành động đến người đó; vẫn là lượt nếu bị choáng và bỏ hành động |
| Lượt chính | Lượt ở pha `main`; không tính Lượt Thêm ở pha `extra` |
| Lượt Thêm | Quyền vào hàng đợi pha `extra`; không chen ngay vào hàng chính, tối đa một/người/vòng |
| Hành động / lần thi triển | Một lệnh được giải; có thể có nhiều hit, nhiều mục tiêu và phản ứng chen vào |
| Hành động thành công | Lệnh vượt kiểm tra và thực sự được thi triển; khác với bị bỏ lượt hoặc lệnh bị từ chối |
| Hit / lần trúng | Một bước damage của hành động; không phải lượt hoặc lần thi triển riêng |
| Phản ứng / đòn tự động | Counter, FuA, xung triệu hồi… có context riêng nhưng không tự cấp một lượt mới |
| Encounter / phòng / phase | Ranh giới nội dung, không tự đồng nghĩa kết thúc vòng hoặc kết thúc chuyến |

`actionCount`, số damage event, số lượt xuất hiện trong log và thời gian animation **không phải đồng hồ thay thế**. Hiện `actionCount` còn tăng ở nhánh choáng/vận sức; boss có nhiều move trong một lượt.

## 2. Hợp đồng bắt buộc khi thêm cơ chế

Trước khi viết handler, điền các mục sau trong tài liệu chuyên đề hoặc mô tả thay đổi. Đây là bảng quyết định thiết kế, **không phải các field JSON mới để tự thêm vào data**.

| Mục phải chốt | Câu hỏi |
| --- | --- |
| Đơn vị và chủ đồng hồ | Vòng, lượt chính, mọi lượt, lần thi triển, hit hay charge? Của nguồn hay mục tiêu? |
| Điểm bắt đầu | Khi cast, khi thực sự trúng/áp dụng, đầu vòng sau, hay khi rời mode? |
| Lần đầu và thời điểm giảm | Có tính lượt/vòng tạo hiệu ứng? Giảm đầu hay cuối mốc? Hiệu quả còn áp dụng cho hit cuối trước khi hết không? |
| Bỏ lượt / Lượt Thêm | Choáng có giảm? Pha extra có giảm? Người đã gục không tới lượt xử lý theo cách nào? |
| Lệnh thất bại / không có tác dụng | Thiếu MP, target sai, bị từ chối, đánh hụt, khiên/buff không áp được thì tiêu gì? |
| Phản ứng / nhiều move | Có kích từ phản ứng không? Một skill nhiều hit/boss nhiều move tiêu một hay nhiều lần? |
| Làm mới và thay thế | Refresh, cộng stack, thay loại hay bỏ qua? Snapshot hệ số cũ có bị thay không? |
| Kết thúc | Hết hạn, dispel/cleanse, chủ gục, tài nguyên0, thắng/thua: có exit/refund/cleanup nào? Bao nhiêu lần? |
| Carry / lưu | Qua wave, phase boss, encounter Chronicle, reload và trận mới giữ/xóa gì? |
| Điểm cập nhật và chống lặp | Hàm/nhánh nào sở hữu việc tick/reserve/settle? Cách tránh tick hoặc refund hai lần? |

Không tự hiểu “3 lượt” là “3 lần cast”. Nếu tài liệu không đủ xác định đồng hồ, ghi điểm chưa chốt và làm rõ trước khi chọn hành vi. Giữ contract cũ đã duyệt; không áp mặc định mới lên mọi status/mode.

## 3. Các đồng hồ đang có

| Loại hiện hành | Nơi cập nhật | Điều phải giữ |
| --- | --- | --- |
| Status không khai `durationClock` | `finishStatuses` | Giảm theo lượt thực tế đủ điều kiện, gồm lượt phụ; nhánh choáng cũng gọi. Không thay bằng luật main_turn |
| Status `main_turn` | `finishStatuses`, bỏ tick ở `phase=extra` | Bỏ lượt chính vì choáng vẫn tính; lượt phụ không giảm thời hạn |
| Status `round` | `expireRoundEffects` | Deadline `expiresAfterRound`; kiểm tra đầu/cuối vòng, không tick lại tại cuối mỗi lượt |
| Độc / DoT | `beginTurn` | Tick và giảm remaining trước hồi phục; không giảm thêm ở `finishStatuses`. Hiện chạy ở lượt thực tế, kể cả extra, trước khi xét choáng |
| Status persistent / charges | `applyStatus` và hook tiêu tương ứng | Không giảm thời gian nếu persistent/remaining=null. Tiêu charge theo điều kiện riêng, không theo lượt tự động |
| Damage buff `damageUses` | `captureDamageBuffs` / `settleDamageBuffs` | Một charge mỗi hành động có direct damage hợp lệ, không mỗi hit/địch. Buff yếu vẫn tiêu nếu thuộc tập đủ điều kiện |
| CD kỹ năng | Gán khi thi triển hoặc mode exit; giảm ở `startRound` | CD2 cast ởR khóaR+1/R+2, dùng lạiR+3. Lượt Thêm không giảm CD |
| CD gear / proc theo vòng | `gear-effects.js` | Ready tại `R + cooldownRounds`; khác quy ước CD kỹ năng. Chỉ reserve/tiêu khi điều kiện kích hoạt thỏa theo hook |
| Mode `rounds` | `enterCombatMode` / `checkCombatMode` | Deadline vòng, tính vòng gọi; không gia hạn do nhiều lượt hoặc chuyển phòng |
| Mode `turns` | `spendModeTurn` và exit check | Mặc định mọi lượt của chủ, kể cả lượt gọi, lượt phụ và choáng; mode khai `durationClock:main_turn` bỏ trừ ở Extra, vẫn trừ lượt chính bị Choáng; không giảm khi người khác hành động |
| Vòng đếm trên thẻ nhân vật | Theo thời hạn thực của engine | Dạng theo vòng hiển thị số vòng gồm vòng hiện tại. Dạng theo lượt hiển thị số lượt tương ứng của chủ. Dạng phụ thuộc tài nguyên hoặc điều kiện khác không có thời hạn để đếm. |
| Mode tài nguyên | `checkCombatMode` | Theo `resource`/`team_resource` và reason được khai báo; không tự đổi thành CD hay deadline vòng |
| Trường / companion / Oán Hận | Module riêng | Deadline/hook riêng; không gọi tick status để mô phỏng chúng |

`finishStatuses` chỉ xử lý các instance thuộc `oldStatuses` đã chụp. Instance mới hoặc refresh được `applyStatus` thay thế trong chính hành động không bị trừ ngay như instance cũ. Đừng đổi sang so mỗi ID mà không kiểm tra lại hành vi refresh.

### Hồi sinh và Che chắn (không dùng đồng hồ riêng)

- Effect `revive` chạy ngay khi effect được giải; không có clock, không thêm lượt. Người đã gục được đặt lại HP/MP đầy và không nằm trong queue của vòng đang diễn ra — queue vòng kế mới dựng lại theo `startRound`. **Mọi status trên người đã gục bị xóa sạch, kể cả Vết Thương Sâu**; Kế Ước Thế Chấp và nợ HP cũng bị xóa. Người còn sống chỉ được trả nợ Kế Ước, giữ các status khác. Cooldown của kỹ năng hồi sinh đi theo bảng CD kỹ năng ở trên.
- Khi gục, engine chỉ xóa **Kế Ước Thế Chấp cùng nợ HP** (`clearLifeDebt`), đóng `combatMode`/formula và giữ cooldown; **buff/debuff khác vẫn nằm trên status của người gục cho tới khi được hồi sinh**. Effect hồi sinh (hoặc nội tại hồi sinh của Vilgard) chịu trách nhiệm xóa toàn bộ status còn lại; không giữ ngoại lệ Vết Thương Sâu.
- Che chắn đổi mục tiêu tại `resolveHit`, không tạo hành động mới. `cover` chỉ áp cho đòn đơn mục tiêu; `coverArea`/`coverReactions` mở thêm cho đòn diện rộng và phản ứng (Liên kích/phản công). `coverTeam` gắn status lên **chính người bảo hộ** và biến nó thành hào quang che cả đội: thời hạn trôi theo lượt chính của người bảo hộ (Vòng Phụ không trừ, lượt choáng Vòng Chính vẫn trừ), đồng đội hành động không ảnh hưởng. Nguồn Che chắn phải còn sống, và đòn nhắm chính người chắn không bị đổi; người bảo hộ gục thì hào quang tắt ngay.
- Giảm đòn Che chắn: hệ số `cover_guard` (nội tại) và giảm đòn Trấn Phái nhân riêng, chặn tổng ở 70%; không tính là status giảm sát thương nên không cộng vào trần 75% của `damageReduction`.

### Nhịp trình bày hành động

Trước mỗi lượt, giao diện chụp chủ lượt, người được ủy lượt và hàng chờ. Giữ thông tin này trong bảng hành động và thanh thứ tự đến khi timeline phát xong, kể cả khi Liên kích hoặc Phản Công xen vào. Chủ lượt và người thi triển có nhãn riêng. Timeline dùng sự kiện đã kết toán và tự hủy khi đổi phiên hoặc rời trang. Trạng thái trình bày chỉ nằm trong phiên giao diện.

Thẻ người thi triển tiến về giữa sân, dừng 85 ms trước khi thi triển, rồi dừng 90 ms sau hit hoặc hiệu ứng cuối trước khi lùi lại. Tốc độ Nhanh dùng hai khoảng dừng 35 ms và 45 ms. Liên kích và Phản Công hiện tại thẻ nguồn với 500 ms đọc ở trạng thái rõ nét giữa hai pha fade. Nhiều nhãn của cùng nguồn có hàng riêng khi thời gian hiển thị trùng nhau. Giảm chuyển động giữ phần chữ và bỏ dịch chuyển. Ở tốc độ Thường, VFX chung giữ 440 ms và hai hit liên tiếp trong cùng chiêu cách nhau 115 ms. Tốc độ Nhanh, Giảm chuyển động và các mốc chạm của VFX riêng giữ nhịp cũ.

## 4. Bản đồ luồng thực thi

### Đầu vòng: `startRound`

Giới hạn hòa chung là 240 vòng hoàn tất kể từ `roundOffset` của trận, tính cả Vòng Phụ và kết toán cuối vòng. Khi kết quả vẫn chưa ngã ngũ, engine chốt hòa trước khi mở vòng kế tiếp. Đấu Trường và giải Học Viện dùng mốc riêng của từng chế độ. Khi mở được vòng mới, `startRound` tăng số vòng, vào Vòng Chính, cấp lại quyền Lượt Thêm, xử lý hết hạn hiệu ứng và chạy gear hoặc triệu hồi đầu vòng. Sau đó engine lập hàng đợi theo SPD của đơn vị còn sống, giảm hồi chiêu và vào `beginTurn`.

Không reset các limiter/resource tùy tiện khi vào extra hoặc đổi phase boss. Hạn mức mỗi vòng phải cùng nhìn một `battle.round`.

### Đầu lượt: `beginTurn`

Voodoo của Rotary tách chủ ô trong queue với người thực hiện lượt. Wrapper beginTurn xử lý DoT/thời hạn của nguồn rồi chốt delegatedTurn và gọi beginActorTurn cho người nhận; activeActor có thể khác queue[cursor]. Lượt chính được chuyển vẫn tick thời hạn người nhận, kể cả Choáng; lượt phụ không chuyển. Không thay queue bằng ID người nhận hoặc khôi phục lại người thực hiện khi status hết ở cuối hành động. Xem [ROTARY](ROTARY.md) và test/rotary.test.js.

Kiểm tra mode đầu lượt; đánh dấu extra đã dùng nếu có. DoT chạy trước regen/hồi phục và trước kiểm tra choáng. Nếu DoT làm chủ gục, xử lý trạng thái sống/chết và chuyển tiếp; không hồi sinh bằng regen phía sau. Gear/nội tại/regen và đòn tự động đầu lượt có điều kiện riêng, có thể vẫn chạy trước khi lượt chủ động bị choáng.

**Choáng chặn hành động chủ động, không mặc định tắt mọi nội tại.** Không đưa việc trừ toàn bộ thời hạn lên đầu lượt để “tiện bắt choáng”, vì có thể làm hiệu ứng biến mất trước mốc cần hưởng.

### Hành động thường: `executeAction` → `resolveAction`

Kiểm tra quyền lệnh, MP/tài nguyên/CD và target trước chi phí. Giải effect/hit, context, gear, status và các phản ứng theo thứ tự hiện hữu; cuối hành động có `spendModeTurn` rồi kiểm tra mode. Khi `endTurn=true`, chạy passive cuối lượt và `advance`.

Nhánh hợp lệ này không bao phủ mọi lượt. Lệnh bị từ chối không tự chuyển queue/tick thời hạn; nếu muốn thêm cơ chế xử phạt lệnh lỗi phải được thiết kế riêng.

### Choáng mất lượt: nhánh `skipTurn` trong `beginTurn`

Hiện gọi `finishStatuses`, tăng actionCount, `spendModeTurn`, kiểm tra mode, passive cuối lượt rồi `advance`. Không có cast/MP/lựa chọn của người chơi. Nhánh này phải được đối chiếu với cuối lượt hành động thường khi thêm cơ chế đếm lượt.

Nhánh này vẫn xử lý snapshot cũ đang có dạng đếm theo lượt. Các dạng đếm vòng hết ở mốc cuối vòng chung.

### Boss nhiều move, vận sức và forecast

- `executeBossTurn` gọi `resolveAction({endTurn:false})` cho từng move rồi tự kết thúc lượt ngoài vòng lặp. Nhiều move vẫn là một lượt boss.
- Enemy có `windup` có nhánh đặt `preparedMove` và tự gọi status/passive/advance, không nhất thiết đi qua resolveAction ngay ở lần vận sức.
- `forecastBattleAction` cũng gọi `resolveAction({endTurn:false})`, nhưng trên trial clone; không được tiêu clock, RNG, limiter hoặc reward của trận thật.
- Counter/FuA/xung summon thường gọi hit/applyEffect/context riêng, không gọi một lượt chủ động mới.

**Engine hiện chưa có một `finishTurn` chung** cho mọi nhánh. `endTurn:false` không đủ để kết luận “không có effect”, và `resolveAction` không đủ để kết luận “vừa hết một lượt”. Hook `spendModeTurn` hiện vẫn nằm trong resolveAction; nếu tái dùng mode-turn cho boss nhiều move phải kiểm chứng không tiêu mỗi move. Tài liệu này không tuyên bố trường hợp đó đã được triển khai hoặc kiểm thử.

### Nội tại khi bắt đầu Vòng Phụ

`finishPhase` chốt queue Extra theo quyền đã cấp và người còn sống, phát sự kiện phase rồi chạy `triggerExtraPhasePassives` trước `beginTurn` của người đầu tiên. Native `extra_phase_resource_buff` (Akane) reserve quota theo unit/vòng rồi tạo tài nguyên, cấp buff clock round đến hết vòng. Không chạy ở từng cast hay mỗi lượt Extra. Choáng không chặn; KO trước ranh giới không vào queue. Nguồn tạo từ native không kích phản ứng kỹ năng tạo trực tiếp. Snapshot đang ở Extra không chạy lại hook chỉ vì restore. Xem AKANE.md.

### Chuyển tiếp và kết thúc

`advance` kiểm tra kết quả, đi qua các ô gục bằng `isAlive`, rồi gọi beginTurn hoặc finishPhase. Hết main có quyền extra thì tạo hàng extra, kể cả trường hợp quyền đã cấp nhưng người nhận đều gục; cuối vòng kết toán sau toàn bộ extra.

`finishMainRound` có guard `endOfRoundResolvedRound`, chạy summon cuối vòng/expiry/mode, nội tại cuối vòng và hết hạn các trường/trạng thái vòng rồi mới vòng sau. Giữ thứ tự cụ thể trong source khi thêm hook; không coi hết main là đã hết vòng.

Khi kết quả thật đã chốt, không chạy thêm vòng/lượt tương lai để hồi MP hoặc trả thưởng. Mode/refund/cleanup đi qua `checkCombatMode`/`leaveCombatMode`; phải idempotent. Victory giữa chuyến và boss đổi phase không tự là kết thúc trận thật. UI/VFX hoàn thành muộn không được kích cleanup gameplay lần nữa.

## 5. Ma trận nghiệm thu theo trường hợp

Với cơ chế mới, chọn các dòng liên quan và ghi expected trước khi chạy test. Dòng không áp dụng cần lý do; không bắt mọi sửa copy/CSS chạy toàn ma trận.

| Trường hợp | Câu hỏi phải xác nhận |
| --- | --- |
| Tự tạo hiệu ứng trong lượt | Lượt tạo có tính không; thời điểm hết có đúng không? |
| Đồng đội cấp trước lượt / hết lượt mục tiêu rồi mới cấp | Mốc đầu khác nhau thế nào; dùng clock nguồn hay người nhận? |
| Choáng ở main / choáng ở extra | Có tick và exit đúng một lần theo clock, kể cả remaining cuối cùng? |
| Được cấp Lượt Thêm khi đang active | Có tính theo clock đã chọn; không giảm CD vòng thêm lần nữa? |
| Chỉ Phòng thủ / đánh thường / kỹ năng | Clock có phụ thuộc sai vào một loại lệnh? |
| Lệnh thiếu MP / sai target / đang CD | Không mất tiền/tài nguyên/thời hạn hoặc chuyển lượt ngoài thiết kế? |
| Né / khiên chặn / damage0 / áp buff bị chặn | Có tiêu charge, hạn mức hay tạo resource theo điều kiện thực tế? |
| Nhiều hit / AoE / lan / random | Đúng số lần trên mỗi cast, mục tiêu và hit; không tick lượt theo damage event? |
| Counter / FuA / pulse đầu-cuối vòng | Không sinh lượt giả hoặc đệ quy; quota được reserve đúng lúc? |
| Boss nhiều move / chỉ vận sức | Số hành động không bị nhầm thành số lượt; đường không cast vẫn được rà soát? |
| Gục vì DoT đầu lượt / gục trước lượt / Oán HậnHP0 | Không tick/hồi sai, không coi mọi HP0 là chết; cleanup đúng trạng thái? |
| Thắng từ phản ứng / đòn cuối vòng | Không chạy lượt hoặc kết toán tương lai sau outcome, không reward/exit hai lần? |
| Wave/phòng, boss phase, encounter Chronicle | Giữ/reset đúng từng loại nội dung; không khởi tạo lại hạn mức giữa một vòng? |
| Forecast / save fail / checkpoint reload | Trial không sửa live; rollback không mất timer/RNG, resume không tự tặng thời hạn? |
| PvP mirror và hai phe | Dùng actor ID, team và vị trí tương đối nguồn, không hardcode party? |

Lưu ý carry: dungeon/story wave giữ actor theo adapter; phase Miraebolis cùng battle; gặp combat mới trong phiên pháo đài chỉ mang HP/MP, status/CD mới. Chronicle có checkpoint state/RNG, khác Quest/dungeon thường chỉ ở RAM. Xem ENGINE_RULES để tránh gộp ba ranh giới.

## 6. Ví dụ chuẩn — Cerise 3 vòng

Cerise vào dạng trong vòng 1 thì mốc hết hạn là cuối vòng 3, sau Vòng Phụ. Phản công, lượt bị Choáng và Lượt Thêm không dịch mốc đó. Gục hoặc kết thúc trận đóng dạng sớm. Qua đợt/phòng trong cùng trận giữ mốc tuyệt đối.

Xem `test/cerise.test.js` cho luồng Choáng và chuyển vòng qua hành động thật.

## 7. Chuẩn test và review

Test unit của phép tính có thể gọi helper. Nhưng chứng minh lifecycle phải có ít nhất một test đi qua chuyển lượt/pha thực tế từ public entrypoint, tới nhánh mà bug có thể xảy ra. Có thể setup queue để cô lập ca, nhưng đừng gán remaining/round sau bước cần kiểm chứng hoặc tự gọi tick rồi assert đúng giá trị vừa gán.

Đối chiếu trước/sau: remaining/deadline, trạng thái active, số event exit/refund, MP/resource, queue/phase/round và outcome khi liên quan. Dùng RNG kiểm soát; không sửa save thật. `validateContent` trả mảng lỗi: kiểm tra mảng rỗng, không dùng doesNotThrow thay cho nội dung kết quả.

Reviewer phải trả lời: **các đường không cast đã được kiểm tra chưa; phần nào cập nhật đúng một lần; test có đi qua đường đó không?** Số test qua không thay cho câu trả lời. Nếu tách lifecycle sang helper chung sau này, kiểm tra từng call site cũ trước khi bỏ nhánh, không refactor toàn engine chỉ để đáp ứng mẫu tên hàm trong tài liệu.

## 8. Bản đồ source/test

| Chủ đề | Nơi đọc |
| --- | --- |
| Round/turn/skip/action/boss/forecast | [battle.js](../src/core/battle.js): startRound, beginTurn, resolveAction, finishStatuses, executeBossTurn, executeEnemyTurn, advance, finishPhase, finishMainRound |
| Mode enter/tick/exit | [combat-modes.js](../src/core/combat-modes.js), [combat-summons.js](../src/core/combat-summons.js), [summon-rules.js](../src/core/summon-rules.js) |
| Round status/shield deadline | [round-effects.js](../src/core/round-effects.js), [turn-order.js](../src/core/turn-order.js) |
| Charge và gear | [charged-buffs.js](../src/core/charged-buffs.js), [status-policies.js](../src/core/status-policies.js), [gear-effects.js](../src/core/gear-effects.js) |
| Sống/chết/Agony | [actor-life.js](../src/core/actor-life.js) |
| Wave/phiên/persistence | [dungeon.js](../src/core/dungeon.js), [story-waves.js](../src/core/story-waves.js), [chronicle-combat.js](../src/core/chronicle-combat.js), [game-context.tsx](../src/runtime/game-context.tsx) |
| Test khởi điểm | [cerise.test.js](../test/cerise.test.js), [extra-turn.test.js](../test/extra-turn.test.js), [summon.test.js](../test/summon.test.js), [recipient-statuses.test.js](../test/recipient-statuses.test.js) |

Những tên file này là điểm bắt đầu, không giới hạn coverage. Khi sửa contract hoặc call site, cập nhật trang này và chuyên đề chịu ảnh hưởng.


## Sinh Mệnh Thế Chấp

`life_mortgage` dùng lượng `debtHp`, không phải đồng hồ lượt hay stack. Hồi phục sau giảm hồi nhận thanh toán nợ trước khi giới hạn theo HP thiếu; chỉ phần HP thực tăng kích hook hồi HP. Choáng/Lượt Thêm không làm hết nợ. Gục hoặc kết thúc thật xóa nợ; victory tiếp wave/phòng và phase giữ nguyên. Snapshot/forecast lưu trong status instance. Xem [hợp đồng và test](LIFE_MORTGAGE.md).

Ngoại lệ Verena: Thế Chấp có thể tiêu làm chi phí; chốt native bonus và lượng tiêu trước damage. Khi đang nợ, nguồn hồi ngoài không trả nợ/hồi HP; tự hồi vẫn theo pipeline. Tất toán xóa nợ rồi mới hồi theo snapshot, choáng không tự xóa nợ. Xem [VERENA](VERENA.md).

Hồn Kiếm: hai limiter tự nhiên theo đội/round dùng chung pha chính/phụ; tạo sau cast thành công, không từ skip/Defend/basic/automatic. Chi phí 4 được chốt trước, tạo mới không trả chi phí cast đó. Buff native +4 ATK/tầng refresh 4 lượt chính; tiêu tài nguyên kích trước hit đầu. Xem [SWORD_SOUL](SWORD_SOUL.md).

Hồn Kiếm mở rộng: Izuna reserve repeat trước Liên kích, chi phí ảo không phát resource-spent thật; Shion chỉ theo tạo trực tiếp, buff3 clock round; Amiya tạo đầu round kể cả1; Kaguya gộp blessed hits theo action context tối đa2/round, cap10 snapshot riêng đội. [Đặc tả](SWORD_SOUL_QUARTET.md).

Miyuki: [MIYUKI_AND_CONTROL](MIYUKI_AND_CONTROL.md) dùng clock mode theo lượt chủ, tự vào từ biến động pool hoặc đầu lượt, không refresh mode đang hoạt động, không re-enter trong cùng callback exit. Choáng theo chỉ số đi qua pipeline applyStatus; boss miễn, ngoại lệ scripted nhện vỡ khiên được đánh dấu riêng.

## Bổ sung Eri / Chiyoko — 05/11/2026

Eri chốt lượng Hồn Kiếm phe mình thực tiêu ở vòng liền trước tại startRound, sau hết hạn hiệu ứng cũ và trước gear/summon/tạo tài nguyên vòng mới. Buff MAG có clock round đến hết vòng, cả Vòng Phụ; Choáng không chặn, gục không cấp. Chiyoko dùng mode permanent đến gục/kết thúc thật, không giảm vì skip/Extra/resource0; boundStatuses cấp Thăng Tiến ảo duy trì cùng mode. Bản escalation bình thường có clock main_turn; hitDamageGrowth đếm theo mục tiêu/hành động, không dùng đồng hồ lượt. Chi tiết và ma trận kiểm chứng: [ERI_CHIYOKO](ERI_CHIYOKO.md).

## Arthur — 06/11/2026
`starting_resource_skill_chance` cấp tài nguyên khởi đầu sau initializeTeamResources cho actor mới, không cấp lại options.partyActors. Sau cast abilityId tương ứng mới xét xác suất theo baseStatValue; Choáng/skip không kích, LượtThêm có cast vẫn kích. Đây không phải tick đầu/cuối vòng. Phase giữ actor không gọi lại khởi tạo. Phòng mới giữ actor và tài nguyên; trận độc lập lấy lạiinitial. `test/arthur-revision.test.js` đi qua advance/beginTurn khi Choáng, Vòng Phụ, chuyển phòng và chuyển phase thật.

## Trấn Phái quan sát trạng thái và cơ hội tài nguyên — 06/11/2026
Kreider/Elise kích sau khi buff/debuff thực sự được apply lên đối thủ; refresh cũng tính. Hộ Ấn/Phong Ấn chặn thì không phát observer. Buff nhận +25%MAG/tầng, cap2, làm mới thời hạn chung4 lượt của người mang; tính cả Lượt Thêm và lượt chính bị Choáng. Instance refresh trong lượt không bị trừ ngay theo oldStatuses. Buff phản ứng từ observer không kích observer khác để tránh đối xứng Elise tự lặp. Gục không nhận; dispel theo buff thường; phòng/wave/phase giữ theo actor carry; trận độc lập đặt lại. Forecast chỉ sửa trial.
Judy chỉ roll bonus khi nội tại thực tăng tài nguyên và còn chỗ cho tầng phụ. Mỗi thất bại +15 điểm%, cap100%; thành công +1 thật reset50%; đầy/nguồn không hợp lệ không roll, không tăng failure. Bộ đếm nằm trên actor, giữ qua phòng/wave/phase, không ghi save chiến dịch; gục không tự reset. Bonus không tự kích lại bonus.

## Sân Khấu và sát thương phép phẳng — 16/11/2026

Sân Khấu dùng deadline vòng độc lập theo phe; hết sau Vòng Phụ của vòng cuối, giữ deadline qua wave. Nguồn gục tắt nội tại khuếch đại nhưng không hủy SPD đã cấp. Buff sát thương phép phẳng chốt MAG nguồn lúc cấp; chỉ tiêu charge khi có hit phép của kỹ năng/Liên kích hợp lệ gây damage, không theo hit/target. Xem [ARIEL](ARIEL.md) và test/ariel.test.js để phân biệt clock vòng, snapshot và charges.

## Charlotte (17/11/2026)

`support_charge_followup` gộp một cast sau toàn hit, tối đa3/vòng theo state chủ nhân, Vòng Phụ dùng chung; cấm self/reaction/automatic. Đặt quota trước resource/effects, thiếu địch hoặc PvP guard từ chối không tiêu. Buff căn bản4 main_turn đếm recipient, Extra không trừ, Choáng vẫn trừ. Buff amp phép2 charge chỉ tiêu sau một cast có hit phép trực tiếp; physical giữ nguyên. Wave/phase giữ state, independent encounter reset. Chi tiết và regression trong [CHARLOTTE.md](CHARLOTTE.md).

## Clark — 17/11/2026
Regen25%/giảm đòn15% dùng3 vòng tuyệt đối, castR hếtR+2 sau Extra, CD3 sẵn sàngR+4, trốngR+3. Regen đầu lượt theo nhịp hiện hữu cả main/extra/Choáng, không kích native cleanse. Native chỉ hồi trực tiếp, xét sau giảm hồi/nợ và HP, kể cả đầy sẵn. Wave/phase giữ deadline; fresh encounter reset. Regression tiến triển thật kiểm tra Choáng và vòng4 trống/vòng5 CD xong; xem [CLARK.md](CLARK.md).

## Mariel — 17/11/2026
Hào quang được đồng bộ theo khiên/nguồn sống trước tính chỉ số và từng hit, không có clock; hit phá khiên hưởng, hit sau không. Che Chắn3 main_turn nguồn, buffRES4 main_turn người nhận, Choáng tính/Extra không tính. Khiên chốt scaling trước effect opt-in, không tự khuếch đại trong cùng cast. Wave/phase giữ state, fresh reset, forecast không sửa live. Xem [MARIEL.md](MARIEL.md).


## Elma · Điện Tích và Quá Tải

- Ghi nhận một lần khi nhân vật khác cùng phe dùng kỹ năng chủ động hoặc phát Liên kích. Xếp theo thứ tự phát sự kiện. Xử lý sau hiệu ứng của nguồn và các phản ứng trực tiếp, trước khi chuyển lượt. Liên kích tự động đầu vòng cũng có thể kích. Số mục tiêu, số hit và sát thương thực nhận không thay đổi số yêu cầu.
- Kiểm tra lại Elma còn sống, ngoài dạng và có địch hợp lệ trước khi giữ một trong hai lần của vòng. Dùng cùng hạn mức qua Vòng Phụ và qua đổi pha boss. Áp dụng giới hạn phản ứng của Đấu Trường. Đánh thường, Phòng thủ, Phản công, bỏ lượt do Choáng và chính Elma không tạo yêu cầu. Choáng chặn lượt chủ động theo luật chung.
- Chiêu 1 luôn đánh trước. Khi đủ 4 Điện Tích, trừ 4 rồi vào Quá Tải. Tại vòng R, đặt mốc hết hạn R+3 sau Vòng Phụ. Lượt Thêm và lượt bị bỏ qua không giảm riêng thời hạn. Không làm mới bằng cách dùng lại chiêu 1 trong dạng. Giảm RES của chiêu 2 theo bốn lượt chính của từng mục tiêu, gồm lượt chính bị Choáng.
- Hết hạn, gục hoặc kết thúc trận độc lập sẽ rời dạng. Các đợt nối tiếp giữ tài nguyên và mốc theo quy tắc chuyển đội hình của chuyến đi. Hàng chờ Liên kích chỉ dùng trong khi xử lý, dọn sau khi giải quyết. Xem [bộ kỹ năng](ELMA.md) và [kiểm thử](../test/elma.test.js).

## Nikola Altes · Nguyên Lý Dao Động Luân Phiên

- Đầu vòng chung, Nikola còn sống vào Hội Tụ ở vòng lẻ hoặc Tán Xạ ở vòng chẵn. Trạng thái hết sau Vòng Phụ. Lượt Thêm, Choáng, hành động của boss và thay đổi mục tiêu không đẩy pha. Khi gục hoặc hết trận, dọn dạng theo luật chung. Nếu hồi sinh giữa vòng, đầu lượt của Nikola khôi phục dạng theo số vòng hiện tại. Trận mới bắt đầu ở Hội Tụ.
- MAG thường trực +15%. Cuộn Dây Cộng Hưởng tốn 10 MP, hồi chiêu 2 vòng và cộng 15 MAG căn bản ở Rank 1 trong 5 lượt chính của Nikola. Lượt Thêm không trừ thời hạn.
- Hai kỹ năng công kích dùng hệ số theo Rank. Hội Tụ nhân hệ số với 1,6. Tán Xạ giữ hệ số gốc ở mục tiêu được chọn và dùng 40% hệ số đó trên từng địch khác, tính RES riêng. Đánh thường giữ nguyên. Dự báo dùng cùng pha với lúc thi triển.
- [Kiểm thử chiến đấu](../test/nikola.test.js) · [Kiểm thử hiệu ứng ánh sáng](../e2e/nikola.spec.ts)

## Gilbert và Ares · Hội Thợ Săn

- Đội hình xuất chiến quyết định thưởng chỉ số căn bản một lần. Đầu vòng chung, Gilbert còn sống hồi MP cho các thành viên hội còn sống theo MP tối đa hiện tại của từng người. Lượt Thêm và đổi pha không tạo thêm lần hồi.
- Dấu Con Mồi đếm lượt chính của người nhận. Chung Một Dấu Chân đếm bốn vòng chung kể cả vòng dùng, áp dụng cùng hệ số cho cả hai người dựa trên đồng đội được chọn. Lượt Thêm theo giới hạn chung của Vòng Phụ. Hiệu Lệnh Tù Và cấp sau đòn đánh, đếm riêng từng người, chiêu nhiều hit tiêu một lần.
- Chiến Ý bắt đầu ở tầng một. Chỉ thi triển thành công khi dạng còn hoạt động mới tăng tầng. Mỗi lần lấy mức cộng ATK ở Rank hiện tại nhân với 1, 1,5 hoặc 2,25. Thời hạn mới tính từ vòng dùng, lần lượt 5, 6 và 7 vòng, kể cả vòng đó. Tái kích hoạt ở tầng ba làm mới 7 vòng. CD ba vòng theo quy tắc dùng ở R thì sớm nhất dùng lại ở R+4.
- Hết hạn sau Vòng Phụ. Choáng, bỏ lượt, vận chiêu, hành động của boss và Lượt Thêm không thay đổi nhịp. Tầng và hạn đi cùng nhân vật giữa các đợt nối tiếp trong cùng chuyến đi. Gục, rời dạng hoặc hết trận dọn tầng và chỉ số. Dự báo dùng bản sao, trận mới bắt đầu ngoài dạng.
- [Chi tiết](HUNTERS_GUILD.md) · [Kiểm thử](../test/hunters-guild.test.js)

Hộ Bầy và Ngủ ở KE7 dùng mốc pha boss và lượt chính của người nhận tương ứng. Xem [Thảo Phạt Phương Bắc KE7](NORTH_KE7.md).

Bay, bong bóng chờ vòng kế tiếp và lần hồi sinh duy nhất của Flynn dùng các ranh giới riêng trong cùng trận. Xem [Thảo Phạt Phương Bắc KE8](NORTH_KE8.md).
