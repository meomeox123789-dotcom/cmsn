# Happy Birthday – Lăng Mộng Dao 🎀

Website sinh nhật phong cách cute/pastel, không cần ảnh cá nhân. Có màn hình mở quà, lời chúc, bảng lời nhắn realtime và nút nhạc nền.

## 1. Chạy website trên máy

Yêu cầu Node.js 18+.

```bash
npm install
npm run dev
```

Mở URL hiển thị trong terminal (thường là http://localhost:5173).

## 2. Bật gửi lời chúc online (Supabase)

Nếu chưa cấu hình Supabase, website vẫn chạy demo và chỉ lưu lời chúc trên trình duyệt đang sử dụng. Muốn mọi người ở các thiết bị khác nhau cùng gửi/đọc lời chúc:

1. Tạo project miễn phí tại https://supabase.com.
2. Mở **SQL Editor**, chạy toàn bộ nội dung `supabase/schema.sql`.
3. Vào **Project Settings → API** (hoặc API Keys), lấy Project URL và anon/public key.
4. Sao chép `.env.example` thành `.env` ở thư mục gốc.
5. Điền:
   - `VITE_SUPABASE_URL=...`
   - `VITE_SUPABASE_ANON_KEY=...`
6. Khởi động lại `npm run dev`.

Chỉ dùng anon/public key ở frontend. **Không bao giờ đưa service_role key vào website.**

## 3. Bật nhạc nền

Tạo thư mục `public/music/` và đặt file nhạc MP3 có quyền sử dụng tại:

`public/music/birthday.mp3`

Nút **Bật nhạc** nằm ở góc trên bên phải. Trình duyệt thường chặn tự phát nhạc nên khách cần chủ động nhấn nút.

## 4. Đưa website lên Internet bằng Vercel

1. Đẩy toàn bộ thư mục dự án lên GitHub.
2. Đăng nhập https://vercel.com → Add New → Project → Import repository.
3. Framework preset: **Vite**; Build command `npm run build`; Output directory `dist`.
4. Trong Environment Variables, thêm `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` (nếu dùng Supabase).
5. Nhấn Deploy. Vercel sẽ cấp một đường link để chia sẻ.

Có thể dùng Netlify tương tự: Build command `npm run build`, Publish directory `dist`.

## 5. Tuỳ chỉnh nội dung

- Lời chúc mở đầu và nội dung chính: `src/App.jsx`
- Màu sắc, font, bố cục: `src/styles.css`
- Tiêu đề / mô tả SEO: `index.html`
- Nhạc: `public/music/birthday.mp3`

## Lưu ý

- Không có ảnh cá nhân; hình minh hoạ dùng emoji và CSS.
- Không cấu hình sẵn tài khoản Supabase, domain hoặc file nhạc có bản quyền. Bạn cần thêm các thông tin/tài nguyên của riêng mình trước khi website có thể hoạt động online đầy đủ.
- Form hiện chưa có CAPTCHA hoặc hàng đợi kiểm duyệt. Nếu chia sẻ công khai rộng rãi, nên bổ sung chống spam/kiểm duyệt lời chúc trước khi phát hành.

## 6. Đồ hoạ 2.5D Pixel (nhân vật & map)

Toàn bộ hình ảnh game (nhân vật, NPC, cây, nhà, lâu đài, nền map, hồ, cầu…) là pixel art nằm trong `public/assets/`:

| Thư mục | Nội dung |
| --- | --- |
| `characters/dao.png` | Nhân vật chính: 4 hướng × 4 frame đi bộ (khung 40×56) |
| `npcs/*.png` | Mimi, Luna, Mưa, Mầm (2 frame idle) |
| `objects/props.png + props.json` | Atlas ~55 vật thể: cây, nhà, lâu đài, rương, cổng, pha lê, vật phẩm, hiệu ứng |
| `maps/ground.png` | Nền thế giới 1664×1120 (đường, hồ, vách đá, hàng rào…) |
| `maps/water_anim.png`, `maps/bridge.png` | Nước chuyển động và cây cầu |
| `maps/world.json` | Danh sách ô va chạm của hồ (tự sinh cùng nền để art và vật lý khớp nhau) |

Muốn chỉnh màu/chi tiết rồi sinh lại toàn bộ ảnh:

```bash
pip install pillow numpy scipy
python3 tools/gen_all.py
```

Hoặc thay trực tiếp các file PNG bằng tranh của bạn (giữ nguyên kích thước khung và tên frame trong `props.json`).

Bố cục vật thể (vị trí cây, đèn, ghế, biển…) nằm ở `src/game/world/worldDecor.ts`. Quy ước 2.5D: mọi vật thể đặt theo **điểm chạm đất**, độ sâu (depth) = toạ độ y nên nhân vật tự đi trước/sau cây và nhà; vật thể cao sẽ mờ đi khi nhân vật đứng sau.

## 7. Lời chúc: `/wish` (gửi) và `/wishwall` (đọc)

- **`/wish`**: bạn bè viết và gửi lời chúc, trang này không hiện lời chúc của ai. Lời chúc gửi lên ở trạng thái `pending`.
- **`/wishwall`**: hòm thư của Mộng Dao. Mỗi lời chúc là một phong thư, bấm vào để mở thư và đọc toàn bộ nội dung (← → chuyển thư, Esc đóng). Thư đã đọc được đánh dấu trong trình duyệt.
- Trong game, mở rương sinh nhật rồi bấm nút **MỞ HÒM THƯ CHÚC MỪNG** (hoặc phím R) để sang `/wishwall` ở tab mới.
- `/wishwall` chỉ mở khi người chơi đã mở rương (đọc cờ `chestOpened` trong localStorage của chính trình duyệt đó); chưa mở thì hiện thông báo niêm phong. Đây là che giao diện, không phải bảo mật thật: lời chúc đã duyệt vẫn đọc được qua API Supabase nếu ai biết cách.
- Muốn xem `/wishwall` khi chưa mở rương (để kiểm tra): mở DevTools → Console, chạy `localStorage.setItem('birthday-quest-world-v1', JSON.stringify({...JSON.parse(localStorage.getItem('birthday-quest-world-v1')||'{}'), chestOpened:true}))` rồi tải lại trang.
- Duyệt lời chúc: Supabase → Table Editor → `birthday_wishes` → đổi `status` thành `approved`. Thư mới tự hiện lên hòm thư (realtime).
- Chạy thêm `supabase/migrations/002_wish_insert_pending_only.sql` trong SQL Editor để khách không tự chèn được lời chúc `approved`.
- Không có Supabase (chạy local): lời chúc lưu trong trình duyệt và coi như đã duyệt; gửi và đọc phải cùng một trình duyệt, cùng địa chỉ (ví dụ `localhost:5173`).
- Khi deploy: `vercel.json` (Vercel) và `public/_redirects` (Netlify) có sẵn để `/wish` và `/wishwall` không bị 404.
- **Sửa lời chúc của người gửi**: gửi xong, người gửi nhận một link sửa riêng (`/wish?edit=<mã>`) và trình duyệt cũng nhớ mã đó (mục "Lời chúc bạn đã gửi từ trình duyệt này"). Chỉ sửa được khi lời chúc còn `pending`; đã duyệt thì khóa. Mã gốc không lưu trên server, chỉ lưu bản băm SHA-256. Cần chạy `supabase/migrations/003_wish_edit_token.sql` (sau 002). Lời chúc gửi trước khi chạy file này không có mã nên không sửa được; cần chỉnh thì sửa trực tiếp trong Table Editor.
- Chạy local không Supabase: lời chúc demo luôn sửa được (kể cả khi đã hiện trong hòm thư) để dễ thử.
