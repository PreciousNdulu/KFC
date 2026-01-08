import React, { useState, useEffect } from 'react';
import { DollarSign, ShoppingCart, TrendingUp, Activity, AlertCircle } from 'lucide-react';
import { orderStore } from '../services/orderStore';
import { messageQueue } from '../services/messageQueue';

const ManagerDashboard = () => {
  const [stats, setStats] = useState(orderStore.stats);
  const [recentOrders, setRecentOrders] = useState([]);

  // Subscribe to real-time updates
  useEffect(() => {
    setRecentOrders(orderStore.getOrders().slice(0, 10));

    const unsubscribe = messageQueue.subscribe('manager', (message) => {
      if (message.type === 'ORDER_STATS_UPDATE') {
        setStats(message.stats);
      } else if (message.type === 'ORDER_UPDATE') {
        setRecentOrders(orderStore.getOrders().slice(0, 10));
      }
    });

    return () => unsubscribe();
  }, []);

  const topItems = Array.from(stats.topItems.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const lowStockItems = [
    { item: 'Chicken Pieces', current: 45, threshold: 100, status: 'warning' },
    { item: 'Burger Buns', current: 78, threshold: 100, status: 'ok' },
    { item: 'French Fries', current: 15, threshold: 50, status: 'critical' }
  ];

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h2 className="text-3xl font-bold mb-6">Manager Dashboard - Real-Time</h2>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center gap-4">
            <DollarSign className="w-12 h-12 text-green-500" />
            <div>
              <p className="text-gray-600">Daily Sales</p>
              <p className="text-3xl font-bold">KSh {stats.dailySales.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center gap-4">
            <ShoppingCart className="w-12 h-12 text-blue-500" />
            <div>
              <p className="text-gray-600">Orders Today</p>
              <p className="text-3xl font-bold">{stats.ordersToday}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center gap-4">
            <TrendingUp className="w-12 h-12 text-purple-500" />
            <div>
              <p className="text-gray-600">Avg Order Value</p>
              <p className="text-3xl font-bold">
                KSh {stats.ordersToday > 0 ? Math.round(stats.dailySales / stats.ordersToday) : 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center gap-4">
            <Activity className="w-12 h-12 text-orange-500" />
            <div>
              <p className="text-gray-600">Active Orders</p>
              <p className="text-3xl font-bold">{recentOrders.filter(o => o.status !== 'ready').length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Top Selling Items */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold mb-4">Top 5 Selling Items (Real-Time)</h3>
          {topItems.length > 0 ? (
            <div className="space-y-3">
              {topItems.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center border-b pb-2">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-sm text-gray-600">{item.sold} sold</p>
                  </div>
                  <p className="font-bold text-green-600">KSh {item.revenue.toLocaleString()}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No sales data yet</p>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <AlertCircle className="text-orange-500" />
            Stock Monitoring
          </h3>
          <div className="space-y-3">
            {lowStockItems.map((item, idx) => (
              <div 
                key={idx} 
                className={`border-l-4 pl-4 py-2 ${
                  item.status === 'critical' ? 'border-red-500 bg-red-50' :
                  item.status === 'warning' ? 'border-orange-500 bg-orange-50' :
                  'border-green-500 bg-green-50'
                }`}
              >
                <p className="font-semibold">{item.item}</p>
                <p className="text-sm text-gray-600">
                  Current: {item.current} / Threshold: {item.threshold}
                </p>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div 
                    className={`h-2 rounded-full ${
                      item.status === 'critical' ? 'bg-red-500' :
                      item.status === 'warning' ? 'bg-orange-500' :
                      'bg-green-500'
                    }`}
                    style={{ width: `${(item.current / item.threshold) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-lg shadow-lg p-6 col-span-2">
          <h3 className="text-xl font-bold mb-4">Recent Orders (Live Updates)</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {recentOrders.map(order => (
              <div key={order.id} className="flex justify-between items-center border-b pb-2">
                <div>
                  <span className="font-bold">#{order.id}</span>
                  <span className="text-sm text-gray-600 ml-2">
                    {order.items.length} items
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold">KSh {order.total}</span>
                  <span className={`px-3 py-1 rounded text-sm ${
                    order.status === 'new' ? 'bg-red-100 text-red-700' :
                    order.status === 'in_progress' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    {order.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManagerDashboard;