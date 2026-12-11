-- =========================================================
-- Bài 2: Phân tích khách hàng
-- Quy ước: Doanh thu = Quantity * UnitPrice, chỉ tính Status = 'Completed'
-- =========================================================

USE shop_db;

-- Câu 2.1
-- Tìm khách hàng có tổng chi tiêu cao hơn mức chi tiêu trung bình
-- của các khách hàng đã có ít nhất 1 đơn Completed (bắt buộc dùng subquery trong HAVING).
SELECT
    c.CustomerID,
    c.FullName,
    SUM(oi.Quantity * oi.UnitPrice) AS TotalSpent
FROM Customers c
JOIN Orders o ON c.CustomerID = o.CustomerID
JOIN OrderItems oi ON o.OrderID = oi.OrderID
WHERE o.Status = 'Completed'
GROUP BY c.CustomerID, c.FullName
HAVING SUM(oi.Quantity * oi.UnitPrice) > (
    SELECT AVG(CustomerTotal)
    FROM (
        SELECT SUM(oi2.Quantity * oi2.UnitPrice) AS CustomerTotal
        FROM Orders o2
        JOIN OrderItems oi2 ON o2.OrderID = oi2.OrderID
        WHERE o2.Status = 'Completed'
        GROUP BY o2.CustomerID
    ) AS avg_sub
)
ORDER BY TotalSpent DESC;

-- Câu 2.2
-- Liệt kê các sản phẩm chưa từng được bán trong đơn Completed nào (bắt buộc dùng NOT EXISTS).
SELECT
    p.ProductID,
    p.ProductName,
    p.Price
FROM Products p
WHERE NOT EXISTS (
    SELECT 1
    FROM OrderItems oi
    JOIN Orders o ON oi.OrderID = o.OrderID
    WHERE oi.ProductID = p.ProductID
      AND o.Status = 'Completed'
)
ORDER BY p.ProductID;

-- Câu 2.3
-- Với mỗi danh mục, tìm sản phẩm có giá cao nhất (bắt buộc dùng correlated subquery).
SELECT
    c.CategoryID,
    c.CategoryName,
    p.ProductID,
    p.ProductName,
    p.Price
FROM Products p
JOIN Categories c ON p.CategoryID = c.CategoryID
WHERE p.Price = (
    SELECT MAX(p2.Price)
    FROM Products p2
    WHERE p2.CategoryID = p.CategoryID
)
ORDER BY c.CategoryID;

-- Câu 2.4
-- Sử dụng bảng tạm customer_summary (CREATE TEMPORARY TABLE):
-- 1) Tạo bảng tạm
DROP TEMPORARY TABLE IF EXISTS customer_summary;

CREATE TEMPORARY TABLE customer_summary (
    CustomerID    INT PRIMARY KEY,
    FullName      VARCHAR(100),
    TotalOrders   INT,
    TotalSpent    DECIMAL(18,2),
    LastOrderDate DATETIME,
    Tier          VARCHAR(20)
);

-- 2) Đổ dữ liệu tổng hợp cho tất cả khách hàng (chưa có đơn Completed thì TotalSpent = 0)
INSERT INTO customer_summary (CustomerID, FullName, TotalOrders, TotalSpent, LastOrderDate, Tier)
SELECT
    c.CustomerID,
    c.FullName,
    COUNT(DISTINCT o.OrderID) AS TotalOrders,
    COALESCE(SUM(oi.Quantity * oi.UnitPrice), 0) AS TotalSpent,
    MAX(o.OrderDate) AS LastOrderDate,
    NULL AS Tier
FROM Customers c
LEFT JOIN Orders o
    ON c.CustomerID = o.CustomerID
   AND o.Status = 'Completed'
LEFT JOIN OrderItems oi
    ON o.OrderID = oi.OrderID
GROUP BY c.CustomerID, c.FullName;

-- 3) Dùng UPDATE ... CASE để gán Tier
UPDATE customer_summary
SET Tier = CASE
    WHEN TotalSpent >= 50000000 THEN 'VIP'
    WHEN TotalSpent >= 20000000 THEN 'Gold'
    ELSE 'Normal'
END
WHERE CustomerID > 0;

-- 4) Thống kê số khách hàng và tổng chi tiêu theo từng Tier, sau đó xóa bảng tạm
SELECT
    Tier,
    COUNT(*) AS CustomerCount,
    SUM(TotalSpent) AS TotalTierSpent
FROM customer_summary
GROUP BY Tier
ORDER BY FIELD(Tier, 'VIP', 'Gold', 'Normal');

DROP TEMPORARY TABLE IF EXISTS customer_summary;
