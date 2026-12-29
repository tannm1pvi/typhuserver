# Tỷ phú Xuyên Việt

- `index.html`: toàn bộ game, chạy trên GitHub Pages.
- `server/`: server chơi online, chạy trên Cloudflare Workers + Durable Objects.

## Đưa lên lần đầu

1. Chép `index.html`, `server/`, `.gitignore`, `README.md` vào repo rồi push.
2. Vào dash.cloudflare.com → **Workers & Pages** → **Create application** → nối GitHub, chọn repo này.
   - Tên project: `ty-phu-server` (phải trùng `name` trong `server/wrangler.jsonc`)
   - Root directory / Path (có thể nằm trong Advanced settings): `server`
   - Build command: để trống. Deploy command: `npx wrangler deploy`
3. Mở địa chỉ `https://ty-phu-server.<tên>.workers.dev`. Thấy "Server Ty phu Xuyen Viet dang chay." là được.
4. Trong `index.html`, tìm `const SERVER = '';` và dán địa chỉ đó vào giữa hai dấu nháy, rồi push.
5. Khi chạy ổn, đổi `ALLOWED_ORIGINS` trong `server/wrangler.jsonc` từ `*` thành `https://<username>.github.io`
   (không có tên repo, không có dấu / ở cuối), rồi push.

Từ đó mỗi lần push, GitHub Pages và Cloudflare đều tự cập nhật.

## Deploy bằng máy của bạn (thay cho bước 2)

Cần Node.js 22.19 trở lên.

    cd server
    npm install
    npx wrangler login
    npx wrangler deploy

Chạy thử trên máy: `npm run dev`, đặt `SERVER = 'http://127.0.0.1:8787'`, rồi mở game bằng `python3 -m http.server`.

## Sửa luật chơi

Luật nằm trong `<script id="engine">` của `index.html`. Sửa xong phải chạy `cd server && npm run sync`
để chép sang `server/src/engine.js`, nếu không web và server sẽ lệch luật.

## Thời gian và giới hạn

Nằm ở đầu `server/src/room.js`: trả lời trao đổi 25 giây, mỗi lần đấu giá 20 giây,
rớt mạng 45 giây thì máy chơi thay, cả phòng rời đi thì giữ ván 10 phút.
