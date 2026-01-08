-- KFC Kiosk System Database Schema
-- Run this in MySQL to create the database structure

-- Create database
CREATE DATABASE IF NOT EXISTS kfc_kiosk_system;
USE kfc_kiosk_system;

-- Menu items table
CREATE TABLE IF NOT EXISTS menu_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    category ENUM('burgers', 'chicken', 'meals', 'sides', 'drinks') NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    image VARCHAR(10),
    available BOOLEAN DEFAULT TRUE,
    sizes JSON,
    spice_levels JSON,
    add_ons JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_number VARCHAR(20) UNIQUE NOT NULL,
    total DECIMAL(10, 2) NOT NULL,
    status ENUM('new', 'in_progress', 'ready', 'completed', 'cancelled') DEFAULT 'new',
    estimated_time INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Order items table
CREATE TABLE IF NOT EXISTS order_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    menu_item_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    size VARCHAR(50),
    spice VARCHAR(50),
    add_ons JSON,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
);

-- Order status history table
CREATE TABLE IF NOT EXISTS order_status_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    status ENUM('new', 'in_progress', 'ready', 'completed', 'cancelled') NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_order_id (order_id)
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    method ENUM('cash', 'card', 'mpesa', 'other') NOT NULL,
    status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
    transaction_id VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- Inventory table
CREATE TABLE IF NOT EXISTS inventory (
    id INT PRIMARY KEY AUTO_INCREMENT,
    item_name VARCHAR(100) NOT NULL UNIQUE,
    current_stock INT NOT NULL DEFAULT 0,
    threshold INT NOT NULL DEFAULT 50,
    unit VARCHAR(50),
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert sample menu items
INSERT INTO menu_items (name, category, price, image, available, spice_levels, sizes, add_ons) VALUES
('Zinger Burger', 'burgers', 650.00, '🍔', TRUE, '["Mild", "Hot", "Extra Hot"]', NULL, NULL),
('Streetwise 2', 'meals', 450.00, '🍗', TRUE, NULL, '["Regular", "Large"]', NULL),
('6 Pc Wings', 'chicken', 550.00, '🍗', TRUE, NULL, NULL, '["BBQ Sauce", "Hot Sauce"]'),
('Colonel Burger', 'burgers', 700.00, '🍔', TRUE, NULL, NULL, NULL),
('Chips', 'sides', 150.00, '🍟', TRUE, NULL, '["Regular", "Large"]', NULL),
('Coleslaw', 'sides', 100.00, '🥗', TRUE, NULL, NULL, NULL),
('Coca Cola', 'drinks', 120.00, '🥤', TRUE, NULL, '["Regular", "Large"]', NULL),
('Family Feast', 'meals', 2500.00, '🍱', TRUE, NULL, NULL, NULL);

-- Insert sample inventory items
INSERT INTO inventory (item_name, current_stock, threshold, unit) VALUES
('Chicken Pieces', 45, 100, 'pieces'),
('Burger Buns', 78, 100, 'pieces'),
('French Fries', 15, 50, 'kg'),
('Coleslaw Mix', 25, 30, 'kg'),
('Soft Drink Syrup', 60, 40, 'liters');

-- Create views for common queries
CREATE VIEW active_orders AS
SELECT 
    o.id,
    o.order_number,
    o.total,
    o.status,
    o.estimated_time,
    o.created_at,
    COUNT(oi.id) as item_count
FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id
WHERE o.status IN ('new', 'in_progress')
GROUP BY o.id, o.order_number, o.total, o.status, o.estimated_time, o.created_at
ORDER BY o.created_at ASC;

CREATE VIEW daily_stats AS
SELECT 
    DATE(created_at) as date,
    COUNT(*) as total_orders,
    SUM(total) as total_sales,
    AVG(total) as avg_order_value
FROM orders
WHERE status != 'cancelled'
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- Create stored procedure for updating order status
DELIMITER //

CREATE PROCEDURE update_order_status(
    IN p_order_id INT,
    IN p_new_status VARCHAR(20)
)
BEGIN
    UPDATE orders 
    SET status = p_new_status,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_order_id;
    
    INSERT INTO order_status_history (order_id, status)
    VALUES (p_order_id, p_new_status);
END //

DELIMITER ;