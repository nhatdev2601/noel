# Món quà Noel dành cho bạn

Một khung cảnh Giáng Sinh 3D liên tục với cây thông lúa vàng, tuyết rơi, lời chúc và ông già Noel ôm bao Mê Gạo ST25 bay quanh cây. Dự án dùng Next.js App Router, React Three Fiber và Three.js.

## Chạy local

Yêu cầu Node.js 20 trở lên.

```bash
npm install
npm run dev
```

Mở `http://localhost:3000`. Tên người nhận có thể truyền qua URL, ví dụ `http://localhost:3000/?to=Lan`; mặc định là “bạn”.

## Nhạc Noel có lời

`public/audio/merry-christmas.mp3` là bản **We Wish You a Merry Christmas** do Starlifter and Roots in Blue (United States Air Force Band of Mid-America) trình bày. Wikimedia Commons ghi nhận bản thu này là tác phẩm public domain của Không quân Hoa Kỳ: [trang tài nguyên và giấy phép](https://commons.wikimedia.org/wiki/File:We_Wish_You_a_Merry_Christmas_(2020)_-_Starlifter_and_Roots_in_Blue_-_United_States_Air_Force_Band_of_Mid-America.mp3). Nhóm Roots in Blue có ca sĩ: [thông tin nhóm](https://www.music.af.mil/Bands/US-Air-Force-Band-of-Mid-America/Ensembles/rootsinblue/).

Trình phát phát lặp, tăng âm lượng nhẹ khi bắt đầu và chỉ phát sau khi người nhận chạm hộp quà Gạo ST25 dưới gốc cây thông. Lời chúc cũng bắt đầu xuất hiện sau thao tác mở quà.

## Build và deploy Vercel

```bash
npm run build
npm run start
```

Đưa repository lên GitHub, import vào Vercel và giữ cấu hình Next.js mặc định. Không cần biến môi trường, API, đăng nhập hay database.

QR có thể trỏ đến đường dẫn mặc định hoặc tên đã mã hóa URL:

```text
https://ten-du-an.vercel.app/
https://ten-du-an.vercel.app/?to=Lan
https://ten-du-an.vercel.app/?to=Lan%20Anh
```

## Tài nguyên và giấy phép

- `public/images/st25-me-gao.webp`: ảnh bao Mê Gạo ST25 người dùng cung cấp, đã được tối ưu từ ảnh gốc và dùng làm texture 3D.
- `public/models/santa.glb`: Santa Claus Character của Mint, giấy phép CC0 1.0 Universal; texture được nhúng trong model. Nguồn: [Mint](https://mint.gg/free-3d-models/santa-claus-character).
- Không tải model, ảnh hay nhạc từ dịch vụ ngoài khi chạy website. Nhạc MP3 do chủ project bổ sung.

## Hiệu năng và truy cập

- Mật độ particle, pixel ratio và shadow-map được giới hạn tự động trên điện thoại yếu.
- Chuyển động tôn trọng `prefers-reduced-motion`; có giao diện dự phòng nếu WebGL không hoạt động.
- Lời chúc hiển thị bằng HTML để giữ chính xác tiếng Việt; tên trong `?to=` được React escape an toàn.
