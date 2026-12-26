---
name: nhac-thieu-nhi
description: Làm video nhạc thiếu nhi hoạt hình 3D kiểu đồ chơi (kịch bản, lời hát, cảnh dựng bằng code khớp nhịp, phụ đề karaoke, thumbnail, ghép tuyển tập), kiểu cấu trúc Pinkfong nhưng nhân vật và bài hát của riêng mình. Dùng skill này khi người dùng nói tới nhạc thiếu nhi, bài hát cho bé, video cho trẻ em, kênh thiếu nhi, Pinkfong / Cá Mập Con / BabyBus / Cocomelon, "Bé Nghé", "Nhà Nghé", tuyển tập nhạc cho bé, bài hát dạy thói quen / màu sắc / số đếm / tiếng Anh cho trẻ, kể cả khi không nhắc tên skill.
---

# Nhạc thiếu nhi

Video ngang 2K (2560×1440, hình 3D dựng đúng từng điểm ảnh), hoạt hình 3D kiểu đồ chơi dựng bằng code (three.js): nhân vật giống hệt nhau ở mọi tập, nhún
đúng phách, bàn tay làm được động tác thật, không tốn tiền tạo ảnh. Dàn nhân vật mặc định là **gia đình Nghé** (trâu con): `nghe`, `me`, `bo`, `ba`, `ong`; bạn của Nghé: `lulu`.

Repo này làm bài **tiếng Anh**: `lang: "en"`, lời viết thẳng bằng tiếng Anh; trao đổi với người dùng bằng tiếng Việt.

**Học cấu trúc, không lấy tài sản.** Không dùng tên, nhân vật, giai điệu, lời, logo của Pinkfong hay kênh khác, kể cả
trong tiêu đề và tag. Kênh họ ghi rõ là cấm dùng lại; dính bản quyền là mất kênh. Đồng dao dân gian thì được, nhưng nhạc
sĩ Việt Nam có tên tác giả ("Cháu yêu bà", "Rửa mặt như mèo"...) đều còn bản quyền.

Cần: Python 3 (`pip install edge-tts numpy certifi`; tạo bài hát thì thêm các gói ghi đầu `sing.py`), ffmpeg, Node và Playwright (`npm install playwright && npx
playwright install chromium`; máy có sẵn Chromium thì đặt `CHROME_PATH`).

## Quy trình
Dừng cho người dùng duyệt sau bước 1 và bước 4: sửa lời và ảnh tĩnh rẻ hơn dựng lại.

0. **Không trùng lặp (quy tắc của người dùng).** YouTube không trả tiền cho kênh có các video "thay được cho nhau". Mỗi bài mới phải có cốt truyện, bối cảnh,
   cảnh quay và kiểu nhạc (nhịp, giọng điệu, `style`) riêng; giữ nhân vật và giọng hát. Cảnh mới viết trong `scenes.js` cạnh bài. Viết json xong chạy
   `python scripts/trung_lap.py <bài>.json` và sửa đến khi `ĐẠT` (ngưỡng là của ta, không phải của YouTube; đạt không có nghĩa là chắc chắn được duyệt).
1. **Lời bài hát.** Đọc `references/bai-hat.md`. Đưa lời + ý tưởng thumbnail + 3 tiêu đề, chờ duyệt.
2. **Dự án.** Tạo `songs/<bài>/<bài>.json`, chép từ `assets/song.example.json` rồi sửa. Mỗi câu hát là một cảnh.
3. **Bản nháp.** `python scripts/audio.py <bài>.json`: tổng hợp nhạc nền và giọng đọc theo nhịp, để có mốc giờ mà xem
   hình. Đây là giọng máy đọc, **không phải hát**, đừng gọi là bài hát hoàn chỉnh.
4. **Ảnh tĩnh.** `node scripts/render.cjs <bài>.json --stills` và `--thumb`. **Ảnh tĩnh giấu lỗi chuyển động:** cảnh có người chạy, vật nảy, vật hiện ra thì chụp thêm nhiều giây liền nhau bằng `--at 12,12.3,12.6` (ra `build/<bài>/at/`), và xem cổ tay ở cỡ gốc. **Mở xem** `out/*_stills_*.jpg`: sửa cho
   hết cảnh bị cắt đầu, vật đâm xuyên nhau, tay bị che, phụ đề đè động tác chính, và đúng nghĩa câu hát (hát tay bẩn thì tay phải bẩn).
5. **Âm thanh thật: mặc định là bài hát.** `sing.py <bài>.json` (ACE-Step) với `STYLE` có sẵn: giọng nữ trẻ, trẻ em hát theo, ukulele,
   marimba. Đây là kiểu nhạc và giọng người dùng đã chọn, đừng đổi nếu họ không yêu cầu. Lệnh tạo 3 bản, tự chấm bằng nhận dạng
   giọng nói, báo câu nào bị bỏ sót, chọn bản đúng lời nhất, ghi mp3 + mốc giờ từng chữ. Rồi chạy lại `audio.py`.
   - **Gửi mp3 cho người dùng nghe trước khi dựng.** Không ưng thì đổi `--seed`. Mỗi bản khoảng 3 phút (4 nhân, 16 GB RAM).
   - **Mốc giờ bài tiếng Anh do ép khớp chữ (CTC) đo, không dùng giờ của Whisper** (với giọng hát nó sớm hơn thật cả giây, cảnh và phụ đề
     chạy trước tiếng hát). Đo lại bài có sẵn: `sing.py <bài>.json --retime`. Cảnh đổi ở phách ngay trước câu hát; nhân vật nhún theo
     phách đo được vì nhạc máy hát không đều tuyệt đối. Câu hát sót: `"copy": true` (không hát) hoặc `"copy": "thay"` (hát dở).
   - Bản họ thích mà hát sai hoặc sót câu: sửa json theo đúng lời đã hát rồi `sing.py <bài>.json --file bản-đó.wav`. Lệnh này cũng
     dùng cho bài có sẵn từ Gemini / Suno (`prompt.py` viết prompt).
   - Giọng đọc theo nhịp (chỉ khi được yêu cầu): `sing.py --instrumental` rồi `audio.py`. Edge TTS không có giấy phép thương mại rõ ràng.
6. **Dựng.** `node scripts/render.cjs <bài>.json` → `out/<bài>.mp4` ở 2K; thêm `HD=1` trước lệnh thì ra 1080p, nhanh gần gấp đôi (chạy nền; máy 4 nhân không có card đồ họa mất khoảng 22 phút cho bài 2 phút 17; máy có card: đặt `GPU=1`). File gốc khoảng 137 MB (tải lên YouTube dùng file này); GitHub chặn trên 100 MB nên bản đưa lên repo nén lại: `ffmpeg -i vao.mp4 -vf scale=1920:-2:flags=lanczos -c:v libx264 -crf 25 -preset medium -c:a copy -movflags +faststart ra.mp4`.
7. **Xem lại độ liền mạch (bắt buộc, quy tắc của người dùng).** Video không được khựng, đứt đoạn hay không nối tiếp. Kiểm hai lần:
   sau `audio.py` (trước khi dựng, nó tự in `LỖI`) và sau khi dựng (`qa.py` tự chạy `lien_mach.py`). Còn lỗi thì **không gửi video**.
   - Nhạc phải là một đoạn liền của một bản hát: **chỉ được bỏ bớt ở đầu và cuối.** Không cắt nối giữa bài, không dùng câu `break`,
     `copy` (chúng chèn nhạc vào giữa). Máy hát thừa câu thì thêm câu đó vào json; hát sót hay hỏng thì tạo bản khác (`--seed`).
   - "Bé làm theo" (`your_turn`) đặt vào đoạn nhạc không lời **có sẵn** trong bản hát, viết thành câu `"text": ""` và tự ghi mốc trong lrc.
     Đoạn không lời dài thì chia thành nhiều cảnh dưới 8 giây, không cắt bỏ.
   - Giữ `build/<bài>/takes/` đến khi kiểm xong: công cụ so tiếng video với bản hát gốc trong đó.
   - Công cụ không nghe được như người: vẫn nhờ người dùng nghe, nhất là các chỗ chuyển đoạn.
8. **Kiểm tra.** `python scripts/qa.py <bài>.json`. Sửa hết `LỖI`, xem contact sheet. Bạn không nghe được âm thanh, nên
   nhờ người dùng nghe thử và đừng khẳng định nhạc đã hay.
**Góc nhìn của bé (bắt buộc, người dùng đã duyệt).** Trước khi dựng, đóng vai bé 2 tuổi xem ảnh stills và kiểm đủ 6 điểm:
1. Mở đầu vào ngay: mặt to, có việc xảy ra trong giây đầu, hát sau khoảng 3 giây (`"short_intro": true`, thẻ tên `"card_low": true`).
2. Thấy rõ bộ phận đang dạy: mỗi bước một cận cảnh (`cam: "mat"` hoặc `"tay"`), bỏ vật che (`"bon": false`); bài về tay thì phóng tay (`"tay_to": 1.5`) và để bọt thưa (`"foam": 0.16`) cho thấy ngón.
3. "Kẻ xấu" tinh nghịch mà không dễ thương như bạn: vi trùng cau mày, bị xua thì hốt hoảng.
4. Có tiếng động: `"sfx": true` (tự suy từ cảnh), thêm riêng bằng `"sfx": [["splat", 0]]` trong câu.
5. Mặt đúng cảm xúc câu hát: câu lo dùng `face: "lo"`, động tác `lo_lang` để tay không che miệng.
6. Một lần "Your turn!" sau điệp khúc đầu: câu `{"text": "", "break": true, "beats": 8, "your_turn": "Your turn!", "seq": [...]}`
   (mượn đoạn nhạc dạo, không cần hát lại).

9. **Tài liệu đăng (bắt buộc, quy tắc của người dùng).** Mỗi video dựng xong phải kèm tiêu đề, mô tả, tag, 3 thumbnail để video dễ lan rộng: đọc
   `references/dang-video.md`, viết khối `publish`, chạy `publish.py`, gửi `out/<bài>_youtube.md` cùng video. Không chờ được nhắc.

**Tuyển tập:** `python scripts/compile.py out.mp4 a.mp4 b.mp4 ...` ghép không nén lại và in sẵn mốc chương.
**Bản tiếng Anh:** chép thành tên mới, đổi `lang: "en"`, `title`, `logo`, `card` và lời (viết lại cho hợp nhịp, không dịch từng chữ); cảnh giữ nguyên.
**Xem nhanh cử động:** `SCALE3D=.4` trước lệnh `render.cjs` để dựng bản nhẹ.

## Shorts kéo người xem sang video dài

Mỗi video dài làm 2 Short dọc 1080×1920, mỗi Short một đoạn chuyện riêng (15-30 giây), lời mở riêng; 3 giây cuối hiện tên bài đầy đủ.
Trong json: `"shorts_video": [{"tu": câu đầu, "den": câu cuối, "hook": "2\nDÒNG", "full": "FULL SONG\nTÊN", "title", "desc", "doc": {"chỉ số câu": {"cx", "rong"}}}]`.
`render.cjs <bài>.json --short-stills` (xem khung, `doc` sửa câu bị cắt nhân vật) → `--short` (cần `out/<bài>.mp4` để lấy tiếng) → `shorts_doc.py <bài>.json`.

## song.json
| Trường | Ý nghĩa |
|---|---|
| `title`, `logo` | tên bài; tên kênh. `"Boo Boo & Friends"` thì hiện logo hình `assets/logo.png` ở **góc trái** (số bước `buoc` tự chuyển sang phải); tên khác thì hiện chữ ở góc phải. Vẽ lại logo: `render.cjs <bài>.json --logo` (mã ở `scripts/logo.js`). Xem ảnh tĩnh để đầu nhân vật không chui vào logo |
| `bpm`, `key` | nhịp bản nháp. Có `audio` thì tự dò; dò sai thì ghi `bpm`, `offset` (giây của phách đầu) |
| `voice`, `voice_rate`, `voice_pitch` | giọng đọc Edge TTS, mặc định `vi-VN-HoaiMyNeural` / `en-US-AnaNeural` (giọng bé); `"+0%"`, `"+0Hz"` là giọng gốc |
| `music` | nhạc nền không lời cho giọng đọc theo nhịp, do `sing.py --instrumental` tạo |
| `audio`, `lrc` | bài hát thật và mốc giờ: mỗi câu một dòng `[mm:ss.xx]`, đủ cả câu không lời, dòng đầu `[00:00.00]` |
| `thumbnail` | `text` (1-3 từ), `bg`, `cast` (1-2), `act`, `items` (tối đa 3) |
| `sections` | danh sách đoạn: `id`, `kind` (intro, doan, dk, outro), `bg`, `card` (chữ to đầu đoạn), `lines`. `{"use": "dk"}` lặp lại đoạn đã có |

Mỗi câu trong `lines`:

| Trường | Ý nghĩa |
|---|---|
| `text`, `beats` | lời; số phách chia hết cho 4, mặc định 8 |
| `cast` | tối đa 5, từ trái sang phải. Ở `phong_tam`, người **đầu tiên** đứng tại chậu rửa |
| `act` | một động tác, hoặc danh sách theo từng nhân vật |
| `cam` | toan, trung, can, tay (nhìn bàn tay), mat, tren (từ trên xuống), thap (từ dưới lên), cheo / cheo2 (nghiêng phải / trái). Trong một bối cảnh kéo dài, đổi góc mỗi câu cho khỏi giống nhau. Thêm `focus` để máy nhắm vào một người |
| `hat` | ai đang hát (mấp máy miệng). Mặc định người đầu, điệp khúc thì tất cả |
| `dirt`, `foam` | bùn / bọt trên tay, 0-1; `[đầu, cuối]` để đổi dần trong câu; `{"nghe": ...}` cho riêng từng người |
| `trung`, `trung_troi` | số vi trùng quanh tay người đầu (0-6); `true` thì bị nước cuốn đi |
| `hold` | đồ cầm tay: tên, hoặc `{"nghe": "chuoi_boc"}` |
| `di`, `z` | chạy qua các điểm ngang trong câu, vd rượt đuổi `{"nghe": [-1, -3, 3], "me": [2, -1, 1]}`; `z` cho người trước người sau khỏi đâm nhau |
| `troi` | người đầu bật lên từ trong bọt của bồn |
| `vao` | nhân vật này chạy từ ngoài vào ở đầu câu |
| `buoc` | số bước to ở góc trái |
| `fx` | bong_bong, phao_giay, te (té nước), lac (rũ nước) |
| `face`, `khoc` | đè nét mặt; ai đang chảy nước mắt |
| `bun`, `nuoc`, `bon`, `ban` | vũng bùn (dong_que), nước chảy (phong_tam), `false` để cất chậu rửa / cái bàn |
| `tam` | ở `phong_tam`: `true` là người đầu tiên ngồi trong bồn (tự cởi áo), `"trong"` là bồn chưa có ai |\n| `lam`, `goi`, `rau`, `sen`, `khan_quan` | bùn trên mặt và ngực 0-1; bọt gội đầu 0-1; râu bọt 0-1 (`nghe`, `bo`); vòi sen xối nước; người đầu quấn khăn trùm đầu |\n| `vat` | đồ chơi đi theo tay: `[{"do": "bong", "o": "nghe"}]` cầm hai tay (`tay`: 0\|1 thì một tay), `{"do", "tu", "den", "at": [u0, u1]}` chuyền cho bạn, `nay: true` nảy xuống đất |
| `thap` | tháp khối gỗ: số khối hoặc `[đầu, cuối]` để xếp dần trong câu |
| `vuon`, `mam` | vườn rau (dong_que); đĩa rau thay trái cây trên bàn (phong_bep) |
| `card_mau`, `vun_mau` | màu chữ to một dòng (tên màu); màu vụn khi cắn (`fx` vun_banh) |
| `dem`, `ha` | số to nảy theo chữ số tiếng Anh đang hát; hạ/nâng từng nhân vật `{ai: y}` để nấp sau vật |
| `bg`, `x`, `turn`, `card` | đè nền; vị trí ngang `[..]`; góc xoay `{ai: radian}`; chữ to (xuống dòng bằng `\n`) |

- **bg:** dong_que phong_tam phong_bep phong_choi phong_ngu san_khau
- **act:** dung nhay vay vo_tay nhay_cao nghich_bun nhin_tay doi voi khoan chi xoa_long xoa_mu xoa_ke xoa_cai hung_nuoc lau_khan khoe_tay ngui_tay an om buon ngu om_do cam_do dua xin nay_bong xep goi_dau rua_tai rua_mui ky_tay te_nuoc chay lac lon
- **hold:** chuoi chuoi_boc tao xa_phong binh_xa_phong khan vit bong ban_chai khoi thuyen mut ca_rot ca_chua bong_cai bap dau_qua
- **face:** vui cuoi hien ngac_nhien lo buon ngu

Hầu hết bài mới cần thêm động tác, đạo cụ hoặc bối cảnh riêng: **làm thêm, đừng dùng tạm thứ sai nghĩa.** Viết `scenes.js`
cạnh song.json (thứ dùng lại nhiều bài thì đưa hẳn vào `scripts/world.js` cho đạo cụ, bối cảnh; `scripts/cast.js` cho nhân vật, động tác):
```js
import { PROP, ACT, SET, CAST, THREE, mat, ball, cyl, pill, rbox, tube, star, grp } from '/world.js';
PROP.o_to = () => grp(rbox(mat('#ff6f6f', .3), [0, .2, 0], [.8, .3, .4], .1), ...[-.25, .25].map(x => ball('#333333', [x, .05, .2], .1)));
// tay = [x, y, z, xoay x, y, z, nắm 0-1], gốc ở chân nhân vật, vai cao 1.16, tay với tối đa .92; bỏ L thì đối xứng R
ACT.lai_xe = b => ({ R: [.3, 1.1 + .05 * Math.sin(b * Math.PI), .75, 0, -.4, 0, .8], y: .03, face: 'cuoi' });
CAST.em = { ...CAST.nghe, skin: '#ffd23f', dark: '#e8b820', light: '#fff6cf', s: .75 };   // mặc đồ của nghe; thêm do: 'me' để mặc đồ của mẹ
```
`SET.ten = () => ({ g: nhóm, sky: [màu trên, màu dưới], tick(b, L) {} })`, xem mẫu trong `world.js`.

## Ngưỡng tự kiểm
- Liền mạch: `lien_mach.py` 0 lỗi (không nối nhạc giữa bài, không khung hình đứng), cảnh không đổi khi đang hát.
- Lời đầu tiên trước giây thứ 8; mỗi cảnh dưới 8 giây; đổi cỡ cảnh hoặc nền sau mỗi câu.
- Một câu điệp khúc lặp ít nhất 3 lần, kèm một động tác bé làm theo được.
- Từ 3 nền trở lên. Hình minh họa đúng từng câu, xem ảnh tắt tiếng vẫn hiểu chuyện. Câu dưới 10 tiếng.

## Nói thật với người dùng
Hình là 3D kiểu đồ chơi (da trơn mịn, vải có hoa văn, nền để nét), chưa bằng phim 3D của các hãng lớn: vải và tóc chỉ đung đưa, không mô phỏng thật; diễn xuất theo công thức; không có người đóng. Điểm mạnh là đồng nhất, rẻ, ra bài đều. Không hứa lượt xem hay doanh thu.
