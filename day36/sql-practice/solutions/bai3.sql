-- =========================================================
-- Bài 3: Bảo mật và hiệu năng — Indexing trên bảng 1 triệu dòng
-- =========================================================

USE shop_db;

-- ---------------------------------------------------------
-- Chuẩn bị dữ liệu: Tạo bảng OrdersBig với 1.000.000 dòng
-- ---------------------------------------------------------
DROP TABLE IF EXISTS OrdersBig;

CREATE TABLE OrdersBig (
    OrderID     INT AUTO_INCREMENT PRIMARY KEY,
    CustomerID  INT,
    OrderDate   DATETIME,
    Status      VARCHAR(20),
    TotalAmount DECIMAL(18,2)
);

SET SESSION cte_max_recursion_depth = 1000000;

INSERT INTO OrdersBig (CustomerID, OrderDate, Status, TotalAmount)
WITH RECURSIVE n AS (
    SELECT 1 AS i
    UNION ALL
    SELECT i + 1 FROM n WHERE i < 1000000
)
SELECT FLOOR(RAND() * 10000) + 1,
       TIMESTAMPADD(MINUTE, FLOOR(RAND() * 525600), '2026-01-01'),
       CASE i % 10 WHEN 0 THEN 'Cancelled' WHEN 1 THEN 'Pending' ELSE 'Completed' END,
       (FLOOR(RAND() * 50000) + 100) * 1000
FROM n;

ANALYZE TABLE OrdersBig;

-- =========================================================
-- Câu 3.1: Chạy EXPLAIN và EXPLAIN ANALYZE cho Q1 (chưa có index phụ)
-- =========================================================
EXPLAIN
SELECT OrderID, OrderDate, TotalAmount
FROM OrdersBig
WHERE CustomerID = 1234
  AND OrderDate >= '2026-06-01' AND OrderDate < '2026-07-01';

EXPLAIN ANALYZE
SELECT OrderID, OrderDate, TotalAmount
FROM OrdersBig
WHERE CustomerID = 1234
  AND OrderDate >= '2026-06-01' AND OrderDate < '2026-07-01';

-- Kết quả đo thực tế trước khi tạo index:
-- - type          : ALL (Full Table Scan toàn bộ bảng)
-- - possible_keys : NULL
-- - key           : NULL
-- - rows (ước lượng): 996805 (thực tế quét 1.000.000 dòng)
-- - Extra         : Using where
-- - cost          : 100538
-- - Thời gian thực thi (EXPLAIN ANALYZE): actual time=15.5..208 ms (rows=10, loops=1)

-- =========================================================
-- Câu 3.2: Tạo composite index cho Q1 và so sánh trước/sau
-- =========================================================
CREATE INDEX idx_ordersbig_customer_date ON OrdersBig(CustomerID, OrderDate);
ANALYZE TABLE OrdersBig;

EXPLAIN
SELECT OrderID, OrderDate, TotalAmount
FROM OrdersBig
WHERE CustomerID = 1234
  AND OrderDate >= '2026-06-01' AND OrderDate < '2026-07-01';

EXPLAIN ANALYZE
SELECT OrderID, OrderDate, TotalAmount
FROM OrdersBig
WHERE CustomerID = 1234
  AND OrderDate >= '2026-06-01' AND OrderDate < '2026-07-01';

-- Kết quả đo thực tế sau khi tạo idx_ordersbig_customer_date(CustomerID, OrderDate):
-- - type          : range
-- - key           : idx_ordersbig_customer_date
-- - rows (ước lượng): 10
-- - Extra         : Using index condition
-- - cost          : 4.76
-- - Thời gian thực thi (EXPLAIN ANALYZE): actual time=0.0866..0.0893 ms (rows=10, loops=1)
--
-- So sánh trước và sau:
-- - Số dòng phải đọc giảm từ ~1.000.000 dòng xuống còn 10 dòng.
-- - Thời gian thực thi giảm từ ~208 ms xuống ~0.089 ms (nhanh hơn ~2.300 lần).
-- - Chi phí (cost) giảm từ 100538 xuống 4.76.

-- =========================================================
-- Câu 3.3: Tạo covering index để Extra hiển thị Using index
-- =========================================================
DROP INDEX idx_ordersbig_customer_date ON OrdersBig;
CREATE INDEX idx_ordersbig_covering ON OrdersBig(CustomerID, OrderDate, TotalAmount);
ANALYZE TABLE OrdersBig;

EXPLAIN
SELECT OrderID, OrderDate, TotalAmount
FROM OrdersBig
WHERE CustomerID = 1234
  AND OrderDate >= '2026-06-01' AND OrderDate < '2026-07-01';

EXPLAIN ANALYZE
SELECT OrderID, OrderDate, TotalAmount
FROM OrdersBig
WHERE CustomerID = 1234
  AND OrderDate >= '2026-06-01' AND OrderDate < '2026-07-01';

-- Kết quả đo thực tế với covering index idx_ordersbig_covering(CustomerID, OrderDate, TotalAmount):
-- - type          : range
-- - key           : idx_ordersbig_covering
-- - rows          : 10
-- - Extra         : Using where; Using index
-- - cost          : 3.04
-- - Thời gian thực thi (EXPLAIN ANALYZE): actual time=0.0121..0.0148 ms (rows=10, loops=1)
--
-- Giải thích Covering Index:
-- - Covering index là một index chứa đầy đủ tất cả các cột mà câu truy vấn cần dùng
--   (cả trong SELECT, WHERE, JOIN, ORDER BY, GROUP BY).
-- - Nhờ vậy, MySQL đọc toàn bộ dữ liệu cần thiết trực tiếp từ cây B-Tree của secondary index
--   mà không cần quay lại bảng chính (Clustered Index) để thực hiện thao tác "table lookup"
--   (giảm random I/O, Extra hiển thị "Using index").
-- - Lưu ý trong InnoDB: mọi secondary index tự động đính kèm khóa chính (OrderID) ở node lá,
--   nên index (CustomerID, OrderDate, TotalAmount) đã tự bao phủ luôn cả OrderID trong SELECT.

-- =========================================================
-- Câu 3.4: Nếu đổi thứ tự cột thành (OrderDate, CustomerID) có tốt bằng không?
-- =========================================================
-- Trả lời:
-- KHÔNG tốt bằng (CustomerID, OrderDate) đối với truy vấn Q1, vì 2 lý do:
-- 1. Nguyên tắc Leftmost Prefix & Equality before Range:
--    - Trong Q1, CustomerID = 1234 là điều kiện so sánh bằng (=), còn OrderDate là điều kiện khoảng (range: >=, <).
--    - Khi đặt CustomerID đứng trước (CustomerID, OrderDate), B-Tree gom toàn bộ bản ghi của CustomerID = 1234
--      vào một nhánh nhỏ (~100 dòng), rồi dùng OrderDate cắt tiếp trong nhánh đó chỉ còn ~10 dòng liên tiếp.
-- 2. Nếu đảo thành (OrderDate, CustomerID):
--    - Điều kiện đầu tiên là khoảng thời gian 1 tháng (tháng 6 chiếm ~1/12 của 1 triệu dòng ≈ 83.000 dòng).
--    - Trong khoảng OrderDate liên tiếp đó, các giá trị CustomerID bị rải rác không liên tục theo OrderDate,
--      nên MySQL phải quét qua hàng chục nghìn entry trong khoảng tháng 6 của index rồi mới lọc CustomerID = 1234
--      (index range scan rộng hơn rất nhiều, tốn CPU và page reads hơn).

-- =========================================================
-- Câu 3.5: So sánh truy vấn SARGable vs Non-SARGable trên OrderDate
-- =========================================================
CREATE INDEX idx_ordersbig_orderdate ON OrdersBig(OrderDate);
ANALYZE TABLE OrdersBig;

-- Truy vấn A (Non-SARGable: bọc cột OrderDate trong hàm YEAR() và MONTH())
EXPLAIN
SELECT COUNT(*) FROM OrdersBig
WHERE YEAR(OrderDate) = 2026 AND MONTH(OrderDate) = 6;

-- Truy vấn B (SARGable: so sánh trực tiếp cột OrderDate với khoảng giá trị)
EXPLAIN
SELECT COUNT(*) FROM OrdersBig
WHERE OrderDate >= '2026-06-01' AND OrderDate < '2026-07-01';

-- Giải thích:
-- - Truy vấn B dùng được index hiệu quả (type = range, possible_keys có idx_ordersbig_orderdate,
--   rows ước lượng = 166320 — seek thẳng vào nhánh B-Tree của tháng 6/2026).
-- - Truy vấn A KHÔNG dùng được index để tìm kiếm (seek): possible_keys = NULL.
--   Do dùng SELECT COUNT(*), MySQL chọn type = index (Full Index Scan toàn bộ ~996.805 entry
--   của idx_ordersbig_orderdate thay vì đọc bảng chính, vì kích thước index nhỏ hơn bảng),
--   nhưng vẫn phải duyệt qua toàn bộ 1 triệu khóa rồi mới tính YEAR()/MONTH() cho từng dòng.
-- - Khái niệm SARGable (Search ARGument-able):
--   Là viết điều kiện WHERE sao cho cột được đánh index đứng độc lập (không bọc trong hàm,
--   biểu thức toán học hay ép kiểu ngầm) để database có thể thực hiện B-Tree seek/range scan
--   thay vì phải quét toàn bộ dữ liệu để tính biểu thức cho từng dòng.

-- =========================================================
-- Câu 3.6: Nêu 2 tác hại khi tạo quá nhiều index trên một bảng
-- =========================================================
-- 1. Làm chậm các thao tác ghi dữ liệu (INSERT, UPDATE, DELETE):
--    Mỗi khi thêm, xóa hoặc cập nhật cột có đánh index, MySQL phải cập nhật đồng thời
--    tất cả các cây B-Tree của những index liên quan, làm tăng CPU, disk I/O và nguy cơ lock contention.
-- 2. Tốn dung lượng lưu trữ và bộ nhớ RAM (InnoDB Buffer Pool):
--    Mỗi index là một cấu trúc B-Tree riêng chiếm thêm dung lượng ổ đĩa. Khi có quá nhiều index,
--    các index cạnh tranh không gian trong InnoDB Buffer Pool khiến tỷ lệ cache hit giảm,
--    làm tăng đọc đĩa và thậm chí khiến Optimizer mất thêm thời gian chọn query plan.
