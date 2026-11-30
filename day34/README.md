# Day 34 - Ứng dụng Upload File (React + TypeScript + Express + Multer)

Ứng dụng full-stack cho phép người dùng tải lên một hoặc nhiều file từ giao diện React và lưu trữ/phục vụ file tĩnh an toàn trên Express.

## Cấu trúc thư mục

```text
day34/
├── backend/                # Express + TypeScript API (Multer, CORS, Static files)
│   ├── src/
│   │   ├── config/         # Cấu hình thư mục upload, dung lượng, định dạng cho phép
│   │   ├── middlewares/    # Multer middleware, kiểm tra magic bytes, xử lý lỗi
│   │   ├── routes/         # API endpoints upload, liệt kê và xóa file
│   │   ├── utils/          # Chống path traversal và kiểm tra chữ ký file (magic bytes)
│   │   ├── app.ts
│   │   └── server.ts
│   └── uploads/            # Thư mục lưu file đã upload
├── frontend/               # React + TypeScript + Vite
│   └── src/
│       ├── services/       # Gọi API backend
│       ├── types/          # Kiểu dữ liệu TypeScript
│       └── App.tsx         # Giao diện kéo-thả, xem trước, tải lên và quản lý file
└── README.md
```

## Cài đặt và chạy

### 1. Backend (cổng 5000)

```bash
cd day34/backend
npm install
npm run dev
```

### 2. Frontend (cổng 5173)

```bash
cd day34/frontend
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

## API Endpoints

- `GET /api/health` — Kiểm tra trạng thái server.
- `POST /api/upload/single` — Upload 1 file (field name: `file`).
- `POST /api/upload/multiple` — Upload nhiều file, tối đa 5 file/lần (field name: `files`).
- `GET /api/files` — Lấy danh sách các file đã tải lên.
- `DELETE /api/files/:filename` — Xóa một file theo tên.
- `GET /uploads/:filename` — Truy cập static file đã tải lên.

## Các biện pháp bảo mật upload file

1. **CORS whitelist**: Chỉ cho phép origin trong biến môi trường `CORS_ORIGIN` (mặc định `http://localhost:5173`).
2. **Đổi tên file bằng UUID**: Lưu file bằng `crypto.randomUUID()` + phần mở rộng đã chuẩn hóa, loại bỏ tên file gốc có thể chứa ký tự đặc biệt hoặc path traversal.
3. **Kiểm tra extension & MIME type**: Chỉ cho phép `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.pdf`, `.txt`.
4. **Kiểm tra Magic Bytes**: Đọc phần đầu nội dung file để phát hiện file giả mạo phần mở rộng/MIME type (nếu phát hiện không hợp lệ sẽ tự động xóa ngay).
5. **Giới hạn dung lượng và số lượng**: Tối đa 5MB/file và 5 file/lần tải lên.
6. **Phục vụ Static File an toàn**: Tắt directory listing (`index: false`), chặn dotfiles (`dotfiles: 'deny'`), kèm các header `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`, `Cross-Origin-Resource-Policy: cross-origin`.
7. **Chống Path Traversal khi xóa file**: Kiểm tra regex tên file và xác minh đường dẫn thực tế nằm trong thư mục `uploads/`.
