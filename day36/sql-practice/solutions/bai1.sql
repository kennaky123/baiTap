-- =========================================================
-- Bài 1: Báo cáo doanh thu
-- Quy ước: Doanh thu = Quantity * UnitPrice, chỉ tính Status = 'Completed'
-- =========================================================

USE shop_db;

-- Câu 1.1
-- Liệt kê khách hàng gồm: mã KH, họ tên viết hoa toàn bộ,
-- tên miền email và số ngày từ lúc đăng ký đến hôm nay.
SELECT
    CustomerID,
    UPPER(FullName) AS FullNameUpper,
    SUBSTRING_INDEX(Email, '@', -1) AS EmailDomain,
    DATEDIFF(CURDATE(), CreatedAt) AS DaysSinceCreated
FROM Customers
ORDER BY CustomerID;

-- Câu 1.2
-- Thống kê doanh thu theo tháng của năm 2026 gồm:
-- tháng, số đơn, tổng doanh thu và giá trị trung bình mỗi đơn (làm tròn đến hàng đơn vị).
-- Lọc theo khoảng ngày thay vì dùng YEAR(OrderDate) = 2026 để tận dụng index (SARGable).
SELECT
    MONTH(o.OrderDate) AS `Thang`,
    COUNT(DISTINCT o.OrderID) AS `SoDon`,
    SUM(oi.Quantity * oi.UnitPrice) AS `DoanhThu`,
    ROUND(SUM(oi.Quantity * oi.UnitPrice) / COUNT(DISTINCT o.OrderID), 0) AS `TrungBinhMoiDon`
FROM Orders o
JOIN OrderItems oi ON o.OrderID = oi.OrderID
WHERE o.Status = 'Completed'
  AND o.OrderDate >= '2026-01-01'
  AND o.OrderDate < '2027-01-01'
GROUP BY MONTH(o.OrderDate)
ORDER BY `Thang`;

-- Câu 1.3
-- Tìm các danh mục có tổng số lượng bán >= 3 và tổng doanh thu > 20 triệu.
SELECT
    c.CategoryID,
    c.CategoryName,
    SUM(oi.Quantity) AS TotalQuantity,
    SUM(oi.Quantity * oi.UnitPrice) AS TotalRevenue
FROM Categories c
JOIN Products p ON c.CategoryID = p.CategoryID
JOIN OrderItems oi ON p.ProductID = oi.ProductID
JOIN Orders o ON oi.OrderID = o.OrderID
WHERE o.Status = 'Completed'
GROUP BY c.CategoryID, c.CategoryName
HAVING SUM(oi.Quantity) >= 3
   AND SUM(oi.Quantity * oi.UnitPrice) > 20000000
ORDER BY TotalRevenue DESC;

-- Câu 1.4
-- Tìm các thành phố có ít nhất 2 khách hàng khác nhau đã có đơn Completed.
SELECT
    c.City,
    COUNT(DISTINCT c.CustomerID) AS CompletedCustomerCount
FROM Customers c
JOIN Orders o ON c.CustomerID = o.CustomerID
WHERE o.Status = 'Completed'
GROUP BY c.City
HAVING COUNT(DISTINCT c.CustomerID) >= 2;
