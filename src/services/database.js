import mysql from 'mysql2/promise';
import { dbConfig } from '../config/database.config.js';

class DatabaseTier {
  constructor() {
    this.pool = null;
    this.isConnected = false;
  }

  async connect() {
    try {
      this.pool = mysql.createPool(dbConfig);
      
      const connection = await this.pool.getConnection();
      console.log('✅ MySQL Database connected successfully');
      connection.release();
      this.isConnected = true;
      
      return true;
    } catch (error) {
      console.error('❌ Database connection failed:', error.message);
      this.isConnected = false;
      throw error;
    }
  }

  async query(sql, params = []) {
    if (!this.pool) {
      await this.connect();
    }

    try {
      const [rows] = await this.pool.execute(sql, params);
      return rows;
    } catch (error) {
      console.error('Query error:', error.message);
      throw error;
    }
  }

  async transaction(callback) {
    const connection = await this.pool.getConnection();
    
    try {
      await connection.beginTransaction();
      const result = await callback(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async getMenuItems(category = null) {
    let sql = 'SELECT * FROM menu_items WHERE available = TRUE';
    const params = [];
    
    if (category && category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }
    
    sql += ' ORDER BY category, name';
    const items = await this.query(sql, params);
    
    return items.map(item => ({
      ...item,
      sizes: item.sizes ? JSON.parse(item.sizes) : null,
      spiceLevels: item.spice_levels ? JSON.parse(item.spice_levels) : null,
      addOns: item.add_ons ? JSON.parse(item.add_ons) : null
    }));
  }

  async createOrder(orderData) {
    return await this.transaction(async (connection) => {
      const [orderResult] = await connection.execute(
        `INSERT INTO orders (order_number, total, status, estimated_time) 
         VALUES (?, ?, 'new', ?)`,
        [orderData.order_number, orderData.total, orderData.estimated_time]
      );
      
      const orderId = orderResult.insertId;
      
      for (const item of orderData.items) {
        await connection.execute(
          `INSERT INTO order_items (order_id, menu_item_id, name, quantity, price, size, spice, add_ons)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            item.menu_item_id || null,
            item.name,
            item.quantity,
            item.price,
            item.size || null,
            item.spice || null,
            item.addOns ? JSON.stringify(item.addOns) : null
          ]
        );
      }
      
      await connection.execute(
        'INSERT INTO order_status_history (order_id, status) VALUES (?, "new")',
        [orderId]
      );
      
      return { id: orderId, ...orderData };
    });
  }

  async getOrders(filter = {}) {
    let sql = `
      SELECT 
        o.id,
        o.order_number,
        o.total,
        o.status,
        o.estimated_time,
        o.created_at,
        o.updated_at
      FROM orders o
      WHERE 1=1
    `;
    const params = [];
    
    if (filter.status) {
      sql += ' AND o.status = ?';
      params.push(filter.status);
    }
    
    if (filter.today) {
      sql += ' AND DATE(o.created_at) = CURDATE()';
    }
    
    sql += ' ORDER BY o.created_at DESC';
    
    if (filter.limit) {
      sql += ' LIMIT ?';
      params.push(filter.limit);
    }
    
    const orders = await this.query(sql, params);
    
    for (const order of orders) {
      const items = await this.query(
        `SELECT 
          name, quantity, price, size, spice, add_ons
         FROM order_items 
         WHERE order_id = ?`,
        [order.id]
      );
      
      order.items = items.map(item => ({
        ...item,
        addOns: item.add_ons ? JSON.parse(item.add_ons) : []
      }));
    }
    
    return orders;
  }

  async updateOrderStatus(orderId, newStatus) {
    await this.query('CALL update_order_status(?, ?)', [orderId, newStatus]);
    
    const [order] = await this.query(
      'SELECT * FROM orders WHERE id = ?',
      [orderId]
    );
    
    return order;
  }

  async createPayment(paymentData) {
    const [result] = await this.query(
      `INSERT INTO payments (order_id, amount, method, status, transaction_id)
       VALUES (?, ?, ?, 'completed', ?)`,
      [
        paymentData.order_id,
        paymentData.amount,
        paymentData.method,
        paymentData.transaction_id || null
      ]
    );
    
    return { id: result.insertId, ...paymentData };
  }

  async getDailyStats() {
    const [stats] = await this.query(`
      SELECT 
        COALESCE(COUNT(*), 0) as orders_today,
        COALESCE(SUM(total), 0) as daily_sales,
        COALESCE(AVG(total), 0) as avg_order_value
      FROM orders
      WHERE DATE(created_at) = CURDATE()
        AND status != 'cancelled'
    `);
    
    return stats;
  }

  async getTopSellingItems(limit = 5) {
    const items = await this.query(`
      SELECT 
        oi.name,
        SUM(oi.quantity) as sold,
        SUM(oi.quantity * oi.price) as revenue
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      WHERE DATE(o.created_at) = CURDATE()
        AND o.status != 'cancelled'
      GROUP BY oi.name
      ORDER BY revenue DESC
      LIMIT ?
    `, [limit]);
    
    return items;
  }

  async getInventory() {
    return await this.query(`
      SELECT 
        item_name,
        current_stock,
        threshold,
        unit,
        CASE 
          WHEN current_stock < threshold * 0.3 THEN 'critical'
          WHEN current_stock < threshold * 0.5 THEN 'warning'
          ELSE 'ok'
        END as status
      FROM inventory
      ORDER BY current_stock / threshold ASC
    `);
  }

  async close() {
    if (this.pool) {
      await this.pool.end();
      console.log('Database connection closed');
    }
  }
}

export const database = new DatabaseTier();

database.connect().catch(err => {
  console.error('Failed to connect to database on startup:', err);
});