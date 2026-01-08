import { database } from './database.js';
import { messageQueue } from './messageQueue.js';

export const orderStore = {
  ordersCache: [],
  statsCache: {
    dailySales: 0,
    ordersToday: 0,
    topItems: []
  },
  lastSync: null,

  async syncWithDatabase() {
    try {
      const orders = await database.getOrders({ today: true, limit: 50 });
      this.ordersCache = orders;
      
      const stats = await database.getDailyStats();
      const topItems = await database.getTopSellingItems(5);
      
      this.statsCache = {
        dailySales: parseFloat(stats.daily_sales || 0),
        ordersToday: parseInt(stats.orders_today || 0),
        topItems: topItems
      };
      
      this.lastSync = Date.now();
      return true;
    } catch (error) {
      console.error('Failed to sync with database:', error);
      return false;
    }
  },

  async addOrder(orderData) {
    try {
      const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      
      const order = {
        order_number: orderNumber,
        items: orderData.items.map(item => ({
          menu_item_id: item.id,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          size: item.selectedSize,
          spice: item.selectedSpice,
          addOns: item.selectedAddOns
        })),
        total: orderData.total,
        estimated_time: Math.floor(10 + Math.random() * 15),
        timestamp: Date.now()
      };

      const savedOrder = await database.createOrder(order);
      
      await database.createPayment({
        order_id: savedOrder.id,
        amount: order.total,
        method: orderData.paymentMethod || 'card',
        transaction_id: `TXN-${Date.now()}`
      });

      this.ordersCache.unshift({
        ...savedOrder,
        status: 'new',
        id: savedOrder.id
      });
      
      await this.syncWithDatabase();
      
      messageQueue.publish('kitchen', { 
        type: 'NEW_ORDER', 
        order: savedOrder 
      });
      
      messageQueue.publish('manager', { 
        type: 'ORDER_STATS_UPDATE', 
        stats: this.statsCache 
      });
      
      return savedOrder;
    } catch (error) {
      console.error('Failed to add order:', error);
      throw error;
    }
  },

  async updateOrderStatus(orderId, status) {
    try {
      await database.updateOrderStatus(orderId, status);
      
      const orderIndex = this.ordersCache.findIndex(o => o.id === orderId);
      if (orderIndex !== -1) {
        this.ordersCache[orderIndex].status = status;
        this.ordersCache[orderIndex].updated_at = new Date();
        
        const order = this.ordersCache[orderIndex];
        
        messageQueue.publish('kitchen', { 
          type: 'ORDER_UPDATE', 
          order 
        });
        
        messageQueue.publish('manager', { 
          type: 'ORDER_UPDATE', 
          order 
        });
        
        if (status === 'ready') {
          messageQueue.publish('customer', { 
            type: 'ORDER_READY', 
            orderId 
          });
        }
      }
      
      return true;
    } catch (error) {
      console.error('Failed to update order status:', error);
      throw error;
    }
  },

  async getOrders(filter = {}) {
    try {
      if (this.lastSync && (Date.now() - this.lastSync < 5000)) {
        let filtered = [...this.ordersCache];
        if (filter.status) {
          filtered = filtered.filter(o => o.status === filter.status);
        }
        return filtered;
      }
      
      const orders = await database.getOrders(filter);
      this.ordersCache = orders;
      this.lastSync = Date.now();
      
      return orders;
    } catch (error) {
      console.error('Failed to get orders:', error);
      return this.ordersCache;
    }
  },

  async getStats() {
    try {
      await this.syncWithDatabase();
      return this.statsCache;
    } catch (error) {
      console.error('Failed to get stats:', error);
      return this.statsCache;
    }
  }
};

orderStore.syncWithDatabase();

setInterval(() => {
  orderStore.syncWithDatabase();
}, 10000);