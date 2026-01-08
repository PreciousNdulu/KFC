import React, { useState, useEffect } from 'react';
import { Clock, Zap } from 'lucide-react';
import { orderStore } from '../services/orderStore';
import { messageQueue } from '../services/messageQueue';

const KitchenDisplay = () => {
  const [orders, setOrders] = useState([]);
  const [newOrderAlert, setNewOrderAlert] = useState(false);

  // Subscribe to real-time order updates
  useEffect(() => {
    // Load existing orders
    setOrders(orderStore.getOrders());

    // Subscribe to new orders and updates
    const unsubscribe = messageQueue.subscribe('kitchen', (message) => {
      if (message.type === 'NEW_ORDER') {
        setOrders(prev => [message.order, ...prev]);
        setNewOrderAlert(true);
        setTimeout(() => setNewOrderAlert(false), 3000);
      } else if (message.type === 'ORDER_UPDATE') {
        setOrders(prev => prev.map(o => 
          o.id === message.order.id ? message.order : o
        ));
      }
    });

    return () => unsubscribe();
  }, []);

  const updateOrderStatus = (orderId, newStatus) => {
    orderStore.updateOrderStatus(orderId, newStatus);
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'new': return 'bg-red-100 border-red-500';
      case 'in_progress': return 'bg-yellow-100 border-yellow-500';
      case 'ready': return 'bg-green-100 border-green-500';
      default: return 'bg-gray-100';
    }
  };

  const activeOrders = orders.filter(o => o.status !== 'ready');
  const waitingTime = orders.filter(o => o.status === 'new').length > 0 
    ? Math.max(...orders.filter(o => o.status === 'new').map(o => Math.floor((Date.now() - o.timestamp) / 60000)))
    : 0;

  return (
    <div className="max-w-7xl mx-auto p-6">
      {newOrderAlert && (
        <div className="fixed top-20 right-4 bg-red-600 text-white px-6 py-4 rounded-lg shadow-lg animate-pulse z-50">
          <div className="flex items-center gap-2 text-xl font-bold">
            <Zap className="w-6 h-6" />
            NEW ORDER RECEIVED!
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold">Kitchen Display System</h2>
          <div className="flex gap-4 text-lg">
            <span className="bg-red-100 px-4 py-2 rounded font-semibold">
              New: {orders.filter(o => o.status === 'new').length}
            </span>
            <span className="bg-yellow-100 px-4 py-2 rounded font-semibold">
              In Progress: {orders.filter(o => o.status === 'in_progress').length}
            </span>
            <span className="bg-blue-100 px-4 py-2 rounded font-semibold">
              Queue: {activeOrders.length} orders
            </span>
            {waitingTime > 0 && (
              <span className="bg-orange-100 px-4 py-2 rounded font-semibold flex items-center gap-1">
                <Clock className="w-5 h-5" />
                Oldest: {waitingTime}m
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {orders.slice(0, 12).map(order => (
            <div key={order.id} className={`border-4 rounded-lg p-4 ${getStatusColor(order.status)}`}>
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-3xl font-bold">#{order.id}</h3>
                <span className="text-sm text-gray-600">
                  {Math.floor((Date.now() - order.timestamp) / 60000)}m ago
                </span>
              </div>
              
              <div className="mb-4 space-y-1">
                {order.items.map((item, idx) => (
                  <div key={idx} className="text-lg">
                    <strong>{item.quantity}x</strong> {item.name}
                    {item.size && <span className="text-sm text-gray-600"> ({item.size})</span>}
                    {item.spice && <span className="text-sm text-red-600"> - {item.spice}</span>}
                  </div>
                ))}
              </div>

              <div className="text-sm font-semibold mb-3">
                Total: KSh {order.total}
              </div>

              <div className="flex gap-2">
                {order.status === 'new' && (
                  <button
                    onClick={() => updateOrderStatus(order.id, 'in_progress')}
                    className="flex-1 bg-yellow-500 text-white py-2 rounded font-semibold hover:bg-yellow-600"
                  >
                    Start Preparing
                  </button>
                )}
                {order.status === 'in_progress' && (
                  <button
                    onClick={() => updateOrderStatus(order.id, 'ready')}
                    className="flex-1 bg-green-500 text-white py-2 rounded font-semibold hover:bg-green-600"
                  >
                    Mark Ready
                  </button>
                )}
                {order.status === 'ready' && (
                  <div className="flex-1 bg-green-600 text-white py-2 rounded text-center font-semibold">
                    Ready for Pickup ✓
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {orders.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p className="text-xl">No orders yet. Waiting for customers...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default KitchenDisplay;