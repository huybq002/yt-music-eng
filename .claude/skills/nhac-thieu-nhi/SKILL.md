---
name: nhac-thieu-nhi
description: Làm video nhạc thiếu nhi hoạt hình 3D kiểu đồ chơi (kịch bản, lời hát, cảnh dựng bằng code khớp nhịp, phụ đề karaoke, thumbnail, ghép tuyển tập), kiểu cấu trúc Pinkfong nhưng nhân vật và bài hát của riêng mình. Dùng skill này khi người dùng nói tới nhạc thiếu nhi, bài hát cho bé, video cho trẻ em, kênh thiếu nhi, Pinkfong / Cá Mập Con / BabyBus / Cocomelon, "Bé Nghé", "Nhà Nghé", tuyển tập nhạc cho bé, bài hát dạy thói quen / màu sắc / số đếm / tiếng Anh cho trẻ, kể cả khi không nhắc tên skill.
---

# Nhạc thiếu nhi

Video ngang 1920×1080, hoạt hình 3D kiểu đồ chơi dựng bằng code (three.js): nhân vật giống hệt nhau ở mọi tập, nhún
đúng phách, bàn tay làm được động tác thật, không tốn tiền tạo ảnh. Dàn nhân vật mặc định là **gia đình Nghé** (trâu con): `nghe`, `me`, `bo`, `ba`, `ong`.

Repo này làm bài **tiếng Anh**: `lang: "en"`, lời viết thẳng bằng tiếng Anh; trao đổi với người dùng bằng tiếng Việt.

**Học cấu trúc, không lấy tài sản.** Không dùng tên, nhân vật, giai điệu, lời, logo của Pinkfong hay kênh khác, kể cả
trong tiêu đề và tag. Kênh họ ghi rõ là cấm dùng lại; dính bản quyền là mất kênh. Đồng dao dân gian thì được, nhưng nhạc
sĩ Việt Nam có tên tác giả ("Cháu yêu bà", "Rửa mặt như mèo"...) đều còn bản quyền.

Cần: Python 3 (`pip install edge-tts numpy certifi`; tạo bài hát thì thêm các gói ghi đầu `sing.py`), ffmpeg, Node và Playwright (`npm install playwright && npx
playwright install chromium`; máy có sẵn Chromium thì đặt `CHROME_PATH`).

## Quy trình
Dừng cho người dùng duyệt sau bước 1 và bước 4: sửa lời và ảnh tĩnh rẻ hơn dựng lại.

1. **Lời bài hát.** Đọc `references/bai-hat.md`. Đưa lời + ý tưởng thumbnail + 3 tiêu đề, chờ duyệt.
2. **Dự án.** Tạo `songs/<bài>/<bài>.json`, chép từ `assets/song.example.json` rồi sửa. Mỗi câu hát là một cảnh.
3. **Bản nháp.** `python scripts/audio.py <bài>.json`: tổng hợp nhạc nền và giọng đọc theo nhịp, để có mốc giờ mà xem
   hình. Đây là giọng máy đọc, **không phải hát**, đừng gọi là bài hát hoàn chỉnh.
4. **Ảnh tĩnh.** `node scripts/render.cjs <bài>.json --stills` và `--thumb`. **Mở xem** `out/*_stills_*.jpg`: sửa cho
   hết cảnh bị cắt đầu, vật đâm xuyên nhau, tay bị che, phụ đề đè động tác chính, và đúng nghĩa câu hát (hát tay bẩn thì tay phải bẩn).
5. **Âm thanh thật.** Hỏi người dùng muốn kiểu nào, gửi mp3 (`build/<bài>/mix.wav` đổi sang mp3) cho họ **nghe trước khi dựng**:
   - *Giọng đọc theo nhịp:* `sing.py <bài>.json --instrumental` tạo nhạc nền không lời rồi `audio.py` đặt từng cụm chữ rơi đúng
     phách. Tiếng Anh dùng `en-US-AnaNeural` (giọng bé). Không thiếu lời, khớp phụ đề, nhưng là đọc chứ không hát. Khi kiếm tiền
     thì tạo lại giọng này bằng Azure Speech gói trả phí: Edge TTS không có giấy phép thương mại rõ ràng.
   - *Hát:* `sing.py <bài>.json` (ACE-Step) tạo 3 bản, tự chấm bằng nhận dạng giọng nói, chọn bản đúng lời nhất, ghi mp3 + mốc
     giờ từng chữ. Bài có sẵn từ Gemini / Suno (`prompt.py` viết prompt): thêm `--file bai.mp3`. Rồi chạy lại `audio.py`.
   Khoảng 3 phút mỗi bản trên máy 4 nhân, 16 GB RAM. Không ưng thì đổi `--seed`, `style` (hát) hoặc `music_style` (nền).
6. **Dựng.** `node scripts/render.cjs <bài>.json` → `out/<bài>.mp4` (chạy nền; máy 4 nhân không có card đồ họa mất khoảng 10 phút cho bài 2 phút 17; máy có card: đặt `GPU=1`).
7. **Kiểm tra.** `python scripts/qa.py <bài>.json`. Sửa hết `LỖI`, xem contact sheet. Bạn không nghe được âm thanh, nên
   nhờ người dùng nghe thử và đừng khẳng định nhạc đã hay.
8. **Đăng.** Viết tiêu đề, mô tả, tag tiếng Anh; đặt là nội dung dành cho trẻ em; khai báo nội dung tổng hợp nếu YouTube hỏi.

**Tuyển tập:** `python scripts/compile.py out.mp4 a.mp4 b.mp4 ...` ghép không nén lại và in sẵn mốc chương.
**Bản tiếng Anh:** chép thành tên mới, đổi `lang: "en"`, `title`, `logo`, `card` và lời (viết lại cho hợp nhịp, không dịch từng chữ); cảnh giữ nguyên.
**Xem nhanh cử động:** `SCALE3D=.4` trước lệnh `render.cjs` để dựng bản nhẹ.

## song.json
| Trường | Ý nghĩa |
|---|---|
| `title`, `logo` | tên bài; chữ góc phải (tên kênh) |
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
| `cam` | toan, trung, can, tay (nhìn bàn tay), mat. Thêm `focus` để máy nhắm vào một người |
| `hat` | ai đang hát (mấp máy miệng). Mặc định người đầu, điệp khúc thì tất cả |
| `dirt`, `foam` | bùn / bọt trên tay, 0-1; `[đầu, cuối]` để đổi dần trong câu; `{"nghe": ...}` cho riêng từng người |
| `trung`, `trung_troi` | số vi trùng quanh tay người đầu (0-6); `true` thì bị nước cuốn đi |
| `hold` | đồ cầm tay: tên, hoặc `{"nghe": "chuoi_boc"}` |
| `vao` | nhân vật này chạy từ ngoài vào ở đầu câu |
| `buoc` | số bước to ở góc trái |
| `fx` | bong_bong, phao_giay |
| `face`, `khoc` | đè nét mặt; ai đang chảy nước mắt |
| `bun`, `nuoc`, `bon`, `ban` | vũng bùn (dong_que), nước chảy (phong_tam), `false` để cất chậu rửa / cái bàn |
| `bg`, `x`, `turn`, `card` | đè nền; vị trí ngang `[..]`; góc xoay `{ai: radian}`; chữ to (xuống dòng bằng `\n`) |

- **bg:** dong_que phong_tam phong_bep san_khau
- **act:** dung nhay vay vo_tay nhay_cao nghich_bun nhin_tay doi voi khoan chi xoa_long xoa_mu xoa_ke xoa_cai hung_nuoc lau_khan khoe_tay ngui_tay an om buon ngu
- **hold:** chuoi chuoi_boc tao xa_phong binh_xa_phong khan vit bong ban_chai
- **face:** vui cuoi hien ngac_nhien lo buon ngu

Hầu hết bài mới cần thêm động tác, đạo cụ hoặc bối cảnh riêng: **làm thêm, đừng dùng tạm thứ sai nghĩa.** Viết `scenes.js`
cạnh song.json (thứ dùng lại nhiều bài thì đưa hẳn vào `scripts/world.js`):
```js
import { PROP, ACT, SET, CAST, THREE, mat, ball, cyl, pill, rbox, tube, star, grp } from '/world.js';
PROP.o_to = () => grp(rbox(mat('#ff6f6f', .3), [0, .2, 0], [.8, .3, .4], .1), ...[-.25, .25].map(x => ball('#333333', [x, .05, .2], .1)));
// tay = [x, y, z, xoay x, y, z, nắm 0-1], gốc ở chân nhân vật, vai cao 1.16, tay với tối đa .92; bỏ L thì đối xứng R
ACT.lai_xe = b => ({ R: [.3, 1.1 + .05 * Math.sin(b * Math.PI), .75, 0, -.4, 0, .8], y: .03, face: 'cuoi' });
CAST.em = { ...CAST.nghe, skin: '#ffd23f', dark: '#e8b820', light: '#fff6cf', s: .75 };
```
`SET.ten = () => ({ g: nhóm, sky: [màu trên, màu dưới], tick(b, L) {} })`, xem mẫu trong `world.js`.

## Ngưỡng tự kiểm
- Lời đầu tiên trước giây thứ 8; mỗi cảnh dưới 8 giây; đổi cỡ cảnh hoặc nền sau mỗi câu.
- Một câu điệp khúc lặp ít nhất 3 lần, kèm một động tác bé làm theo được.
- Từ 3 nền trở lên. Hình minh họa đúng từng câu, xem ảnh tắt tiếng vẫn hiểu chuyện. Câu dưới 10 tiếng.

## Nói thật với người dùng
Hình là 3D đơn giản, chưa bằng phim 3D của các hãng lớn (không có lông, vải, diễn xuất tinh tế) và không có người đóng. Điểm mạnh là đồng nhất, rẻ, ra bài đều. Không hứa lượt xem hay doanh thu.
