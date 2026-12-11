SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS shop_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE shop_db;

CREATE TABLE Customers (
    CustomerID INT PRIMARY KEY,
    FullName   VARCHAR(100),
    Email      VARCHAR(100),
    City       VARCHAR(50),
    CreatedAt  DATE
);

CREATE TABLE Categories (
    CategoryID   INT PRIMARY KEY,
    CategoryName VARCHAR(50)
);

CREATE TABLE Products (
    ProductID   INT PRIMARY KEY,
    ProductName VARCHAR(100),
    CategoryID  INT,
    Price       DECIMAL(12,2),
    FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID)
);

CREATE TABLE Orders (
    OrderID    INT PRIMARY KEY,
    CustomerID INT,
    OrderDate  DATETIME,
    Status     VARCHAR(20),   -- 'Completed' | 'Cancelled' | 'Pending'
    FOREIGN KEY (CustomerID) REFERENCES Customers(CustomerID)
);

CREATE TABLE OrderItems (
    OrderID   INT,
    ProductID INT,
    Quantity  INT,
    UnitPrice DECIMAL(12,2),
    PRIMARY KEY (OrderID, ProductID),
    FOREIGN KEY (OrderID)   REFERENCES Orders(OrderID),
    FOREIGN KEY (ProductID) REFERENCES Products(ProductID)
);

INSERT INTO Customers VALUES
(1, 'Nguyễn Văn An',   'an.nguyen@gmail.com',   'Hà Nội',  '2025-01-10'),
(2, 'Trần Thị Bình',   'binh.tran@yahoo.com',   'TP.HCM',  '2025-03-05'),
(3, 'Lê Hoàng Cường',  'cuong.le@gmail.com',    'Đà Nẵng', '2025-06-20'),
(4, 'Phạm Minh Dũng',  'dung.pham@outlook.com', 'Hà Nội',  '2025-08-15'),
(5, 'Võ Thị Hoa',      'hoa.vo@gmail.com',      'TP.HCM',  '2026-01-02');

INSERT INTO Categories VALUES (1, 'Điện thoại'), (2, 'Laptop'), (3, 'Phụ kiện');

INSERT INTO Products VALUES
(1, 'iPhone 15',        1, 20000000),
(2, 'Galaxy S24',       1, 18000000),
(3, 'MacBook Air M3',   2, 28000000),
(4, 'Dell XPS 13',      2, 30000000),
(5, 'Tai nghe AirPods', 3,  4500000),
(6, 'Sạc nhanh 20W',    3,   500000),
(7, 'Ốp lưng silicon',  3,   150000),
(8, 'Chuột Logitech',   3,   600000);

INSERT INTO Orders VALUES
(101, 1, '2026-01-15', 'Completed'),
(102, 2, '2026-01-20', 'Completed'),
(103, 1, '2026-02-03', 'Cancelled'),
(104, 3, '2026-02-14', 'Completed'),
(105, 4, '2026-03-01', 'Completed'),
(106, 2, '2026-03-10', 'Completed'),
(107, 5, '2026-03-22', 'Pending'),
(108, 1, '2026-03-25', 'Completed');

INSERT INTO OrderItems VALUES
(101, 1, 1, 20000000), (101, 6, 2, 500000),
(102, 3, 1, 28000000),
(103, 4, 1, 30000000), (103, 8, 1, 600000),
(104, 2, 1, 18000000), (104, 5, 1, 4500000),
(105, 5, 2, 4500000),  (105, 6, 3, 500000),
(106, 4, 1, 30000000), (106, 5, 1, 4500000),
(107, 1, 1, 20000000),
(108, 3, 1, 28000000), (108, 6, 1, 500000);
