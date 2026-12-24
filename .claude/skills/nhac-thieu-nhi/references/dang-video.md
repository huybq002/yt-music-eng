# Tài liệu đăng video (bắt buộc sau mỗi lần dựng xong)

Người dùng đặt quy tắc: **video nào dựng xong cũng phải kèm tài liệu tiêu đề, mô tả, tag, thumbnail**, viết để video có cơ hội
lan rộng nhất. Chưa có tài liệu thì video chưa xong; `qa.py` báo `LỖI`.

1. **Tra từ khóa.** Có vidIQ thì tra lượng tìm và độ cạnh tranh; không có thì tìm web xem các bài đứng đầu cùng chủ đề gọi tên thế
   nào. Ghi rõ với người dùng từ khóa chọn theo số liệu hay theo quan sát.
2. **Viết khối `publish`** trong json của bài, bằng ngôn ngữ của video:
   - `titles`: 3 tiêu đề khác nhau về cách gợi tò mò (tìm kiếm / rắc rối / câu hát), dưới 100 ký tự, từ khóa chính trong 60 ký tự đầu, 1 emoji, tên kênh ở cuối. Đúng nội dung video.
   - `main_keyword`, `hook` (câu đầu mô tả, có từ khóa, người xem thấy trước nút "xem thêm"), `summary`, `learn` (3-5 điều bé học), `cta` (việc bố mẹ và bé làm cùng).
   - `chapters`: `{id đoạn: tên chương}`. `tags`: từ khóa chính trước, rồi biến thể, chủ đề, tên kênh; không tag kênh khác. `hashtags`: đúng 3.
   - `shorts`: 2-3 đoạn nên cắt, kèm mốc giờ và chữ mở đầu.
3. **Ba thumbnail**: `thumbnail` và hai mẫu trong `thumbnail_more`, mỗi mẫu một cảm xúc khác, có trường `why` nói vì sao. Mặt to, một vật gây
   chuyện, tối đa 3 từ, đọc được khi thu nhỏ bằng ngón tay. `render.cjs --thumb` xuất cả ba; **mở xem từng ảnh**.
4. `python scripts/publish.py <bài>.json` → `out/<bài>_youtube.md`. Lời và mốc chương tự lấy từ video.
5. Gửi người dùng tài liệu cùng video và ba thumbnail.

Không hứa video sẽ lên xu hướng. Không dùng tiêu đề, ảnh sai nội dung: bé và bố mẹ thoát ngay thì YouTube ngừng đề xuất, và là vi phạm chính sách.
