# Day 36 — Dựng môi trường MySQL bằng Docker & Thực hành SQL

Bài tập thực hành dựng môi trường MySQL 8.0 bằng Docker Compose (`utf8mb4` tiếng Việt), truy vấn báo cáo doanh thu, phân tích khách hàng và tối ưu hiệu năng truy vấn bằng Index trên bảng 1.000.000 dòng.

---

## Cấu trúc thư mục

```text
sql-practice/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── init/
│   └── 01_schema_and_seed.sql
├── screenshots/
│   ├── docker-compose-ps.png
│   ├── verify-03-customers.png
│   ├── bai3-explain-before.png
│   ├── bai3-explain-after.png
│   └── bai3-explain-sargable.png
├── solutions/
│   ├── bai1.sql
│   ├── bai2.sql
│   └── bai3.sql
└── README.md
```

> Lưu ý: File `.env` chứa thông tin nhạy cảm nên được loại trừ qua `.gitignore` và không đẩy lên Git.

---

## Hướng dẫn khởi chạy môi trường

### 1. Clone repository và di chuyển vào thư mục bài tập

```bash
git clone https://github.com/kennaky123/baiTap.git
cd baiTap/day36/sql-practice
```

### 2. Tạo file `.env` từ `.env.example`

Trên Linux/macOS/Git Bash:
```bash
cp .env.example .env
```

Trên Windows PowerShell:
```powershell
Copy-Item .env.example .env
```

Cập nhật `MYSQL_ROOT_PASSWORD`, `MYSQL_USER`, `MYSQL_PASSWORD` trong `.env` (giữ `MYSQL_DATABASE=shop_db`).

### 3. Khởi chạy MySQL container với Docker Compose

```bash
docker compose up -d
docker compose ps
```

Đợi đến khi container `shop-mysql` chuyển sang trạng thái `healthy` (cổng host `3307` map vào cổng `3306` của container).

### 4. Kết nối vào MySQL và kiểm tra dữ liệu (Mục 0.3)

```bash
docker exec -it shop-mysql mysql -u <MYSQL_USER> -p --default-character-set=utf8mb4 shop_db
```

Chạy kiểm tra:
```sql
SELECT COUNT(*) FROM Customers;
SELECT FullName FROM Customers;
```

### 5. Reset dữ liệu khởi tạo từ đầu (khi cần chạy lại `init/`)

Script trong `/docker-entrypoint-initdb.d` chỉ tự chạy khi volume `mysql_data` còn trống. Nếu muốn xóa volume và khởi tạo lại:

```bash
docker compose down -v
docker compose up -d
```

### 6. Chạy các file lời giải SQL

```bash
docker exec -i shop-mysql mysql -u <MYSQL_USER> -p<MYSQL_PASSWORD> --default-character-set=utf8mb4 --table shop_db < solutions/bai1.sql
docker exec -i shop-mysql mysql -u <MYSQL_USER> -p<MYSQL_PASSWORD> --default-character-set=utf8mb4 --table shop_db < solutions/bai2.sql
docker exec -i shop-mysql mysql -u root -p<MYSQL_ROOT_PASSWORD> --default-character-set=utf8mb4 --table shop_db < solutions/bai3.sql
```

---

## Kết quả kiểm tra môi trường (Mục 0.3)

### Trạng thái container `shop-mysql` (`healthy`)

![docker compose ps](./screenshots/docker-compose-ps.png)

### Kiểm tra số lượng bản ghi và hiển thị tiếng Việt UTF-8 (`utf8mb4`)

![Verify Customers UTF-8](./screenshots/verify-03-customers.png)

---

## Kết quả Bài 3: So sánh `EXPLAIN` / `EXPLAIN ANALYZE` trên bảng `OrdersBig` (1.000.000 dòng)

| Trường hợp | `type` | `key` | `rows` (ước lượng) | `Extra` | Thời gian thực thi (`EXPLAIN ANALYZE`) |
| --- | --- | --- | ---: | --- | --- |
| Trước khi tạo index | `ALL` | `NULL` | `996,805` | `Using where` | `15.5..208 ms` (cost `100538`) |
| Composite index `(CustomerID, OrderDate)` | `range` | `idx_ordersbig_customer_date` | `10` | `Using index condition` | `0.0866..0.0893 ms` (cost `4.76`) |
| Covering index `(CustomerID, OrderDate, TotalAmount)` | `range` | `idx_ordersbig_covering` | `10` | `Using where; Using index` | `0.0121..0.0148 ms` (cost `3.04`) |

### Trước khi tạo index (Full Table Scan)

![EXPLAIN before index](./screenshots/bai3-explain-before.png)

### Sau khi tạo Composite Index và Covering Index (`Using index`)

![EXPLAIN after index](./screenshots/bai3-explain-after.png)

### So sánh SARGable vs Non-SARGable (`OrderDate`)

![EXPLAIN SARGable vs Non-SARGable](./screenshots/bai3-explain-sargable.png)
