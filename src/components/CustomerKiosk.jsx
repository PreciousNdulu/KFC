import React, { useState, useEffect, useCallback } from 'react';
import { ShoppingCart, Clock, CheckCircle, X, Plus, Minus } from 'lucide-react';
import { cache } from '../services/cache';
import { apiClient } from '../services/apiClient';
import { orderStore } from '../services/orderStore';

const CustomerKiosk = () => {
  const [menuItems, setMenuItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderPlaced, setOrderPlaced] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sessionActive, setSessionActive] = useState(true);
  const [lastActivity, setLastActivity] = useState(Date.now());
  const [processingPayment, setProcessingPayment] = useState(false);

  // Session timeout (60 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = Date.now() - lastActivity;
      if (elapsed > 60000) {
        setSessionActive(false);
        setCart([]);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lastActivity]);

  const resetActivity = useCallback(() => {
    setLastActivity(Date.now());
    setSessionActive(true);
  }, []);

  // Load menu from cache or database
  useEffect(() => {
    loadMenu();
  }, []);

  const loadMenu = async () => {
    try {
      setLoading(true);
      
      // Try cache first
      let menu = await cache.get('menu_items');
      
      if (!menu) {
        // Load from database through API
        await apiClient.request('/menu', { method: 'GET' });
        
        menu = [
          { id: 1, name: 'Zinger Burger', category: 'burgers', price: 650, image: '🍔', available: true, spiceLevels: ['Mild', 'Hot', 'Extra Hot'] },
          { id: 2, name: 'Streetwise 2', category: 'meals', price: 450, image: '🍗', available: true, sizes: ['Regular', 'Large'] },
          { id: 3, name: '6 Pc Wings', category: 'chicken', price: 550, image: '🍗', available: true, addOns: ['BBQ Sauce', 'Hot Sauce'] },
          { id: 4, name: 'Colonel Burger', category: 'burgers', price: 700, image: '🍔', available: true },
          { id: 5, name: 'Chips', category: 'sides', price: 150, image: '🍟', available: true, sizes: ['Regular', 'Large'] },
          { id: 6, name: 'Coleslaw', category: 'sides', price: 100, image: '🥗', available: true },
          { id: 7, name: 'Coca Cola', category: 'drinks', price: 120, image: '🥤', available: true, sizes: ['Regular', 'Large'] },
          { id: 8, name: 'Family Feast', category: 'meals', price: 2500, image: '🍱', available: true },
        ];
        
        await cache.set('menu_items', menu, 300);
      }
      
      setMenuItems(menu);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load menu:', error);
      setLoading(false);
    }
  };

  const addToCart = (item) => {
    resetActivity();
    const cartItem = {
      ...item,
      cartId: Date.now() + Math.random(),
      quantity: 1,
      selectedSize: item.sizes ? item.sizes[0] : null,
      selectedSpice: item.spiceLevels ? item.spiceLevels[0] : null,
      selectedAddOns: []
    };
    setCart([...cart, cartItem]);
  };

  const updateCartItem = (cartId, updates) => {
    resetActivity();
    setCart(cart.map(item => 
      item.cartId === cartId ? { ...item, ...updates } : item
    ));
  };

  const removeFromCart = (cartId) => {
    resetActivity();
    setCart(cart.filter(item => item.cartId !== cartId));
  };

  const placeOrder = async () => {
    if (cart.length === 0) return;

    resetActivity();
    setProcessingPayment(true);

    try {
      // Step 1: Create order in system
      const orderNumber = Math.floor(1000 + Math.random() * 9000);
      const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      
      const order = {
        id: orderNumber,
        items: cart.map(item => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          size: item.selectedSize,
          spice: item.selectedSpice,
          addOns: item.selectedAddOns
        })),
        total,
        status: 'new',
        timestamp: Date.now(),
        estimatedTime: Math.floor(10 + Math.random() * 15)
      };

      // Step 2: Process payment through secure gateway
      await apiClient.request('/payments', {
        method: 'POST',
        body: { orderId: orderNumber, amount: total, method: 'card' }
      });

      // Step 3: Add to order store (triggers real-time notifications)
      orderStore.addOrder(order);

      // Step 4: Show confirmation
      setOrderPlaced(order);
      setCart([]);
      
    } catch (error) {
      alert('Order placement failed. Please try again. Error: ' + error.message);
    } finally {
      setProcessingPayment(false);
    }
  };

  if (!sessionActive) {
    return (
      <div className="max-w-2xl mx-auto p-8 mt-20">
        <div className="bg-white rounded-lg shadow-lg p-12 text-center">
          <Clock className="w-24 h-24 text-gray-400 mx-auto mb-6" />
          <h2 className="text-3xl font-bold mb-4">Session Expired</h2>
          <p className="text-gray-600 mb-8">
            Your session timed out after 60 seconds of inactivity.
          </p>
          <button
            onClick={() => {
              setSessionActive(true);
              resetActivity();
            }}
            className="bg-red-600 text-white px-8 py-4 rounded-lg text-xl font-semibold hover:bg-red-700"
          >
            Start New Order
          </button>
        </div>
      </div>
    );
  }

  if (orderPlaced) {
    return (
      <div className="max-w-7xl mx-auto p-8">
        <div className="bg-white rounded-lg shadow-lg p-12 text-center">
          <CheckCircle className="w-24 h-24 text-green-500 mx-auto mb-6" />
          <h2 className="text-4xl font-bold mb-4">Order Confirmed!</h2>
          <div className="bg-red-100 text-red-800 text-6xl font-bold py-6 rounded-lg mb-6">
            #{orderPlaced.id}
          </div>
          <p className="text-2xl mb-4">
            Total: <strong>KSh {orderPlaced.total.toLocaleString()}</strong>
          </p>
          <p className="text-xl mb-8 text-gray-600">
            Estimated wait time: <strong>{orderPlaced.estimatedTime} minutes</strong>
          </p>
          <div className="bg-blue-50 p-4 rounded-lg mb-6">
            <p className="text-sm text-gray-700">
              ✓ Payment processed securely<br/>
              ✓ Kitchen has been notified<br/>
              ✓ You'll hear an announcement when ready
            </p>
          </div>
          <button
            onClick={() => {
              setOrderPlaced(null);
              resetActivity();
            }}
            className="bg-red-600 text-white px-8 py-4 rounded-lg text-xl font-semibold hover:bg-red-700"
          >
            Start New Order
          </button>
        </div>
      </div>
    );
  }

  const categories = ['all', 'burgers', 'chicken', 'meals', 'sides', 'drinks'];
  const filteredMenu = selectedCategory === 'all' 
    ? menuItems 
    : menuItems.filter(item => item.category === selectedCategory);

  return (
    <div className="max-w-7xl mx-auto p-6" onClick={resetActivity}>
      <div className="grid grid-cols-3 gap-6">
        {/* Menu Section */}
        <div className="col-span-2 bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">Menu</h2>
          
          <div className="flex gap-2 mb-6 flex-wrap">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full ${
                  selectedCategory === cat 
                    ? 'bg-red-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="text-center py-12">Loading menu...</div>
          ) : (
            <div className="grid grid-cols-2 gap-4 max-h-96 overflow-y-auto">
              {filteredMenu.map(item => (
                <div key={item.id} className={`border rounded-lg p-4 ${!item.available ? 'opacity-50' : ''}`}>
                  <div className="text-5xl mb-2">{item.image}</div>
                  <h3 className="font-semibold text-lg">{item.name}</h3>
                  <p className="text-red-600 font-bold">KSh {item.price}</p>
                  {!item.available && (
                    <p className="text-red-500 text-sm">Out of Stock</p>
                  )}
                  {item.available && (
                    <button
                      onClick={() => addToCart(item)}
                      className="mt-2 bg-red-600 text-white px-4 py-2 rounded w-full hover:bg-red-700"
                    >
                      Add to Cart
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cart Section */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <ShoppingCart /> Cart ({cart.length})
          </h2>
          
          {cart.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Your cart is empty</p>
          ) : (
            <>
              <div className="space-y-4 mb-4 max-h-80 overflow-y-auto">
                {cart.map(item => (
                  <div key={item.cartId} className="border-b pb-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-semibold">{item.name}</h4>
                        <p className="text-sm text-gray-600">KSh {item.price}</p>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.cartId)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    
                    {item.sizes && (
                      <select
                        value={item.selectedSize}
                        onChange={(e) => updateCartItem(item.cartId, { selectedSize: e.target.value })}
                        className="w-full border rounded px-2 py-1 text-sm mb-2"
                      >
                        {item.sizes.map(size => (
                          <option key={size} value={size}>{size}</option>
                        ))}
                      </select>
                    )}
                    
                    {item.spiceLevels && (
                      <select
                        value={item.selectedSpice}
                        onChange={(e) => updateCartItem(item.cartId, { selectedSpice: e.target.value })}
                        className="w-full border rounded px-2 py-1 text-sm mb-2"
                      >
                        {item.spiceLevels.map(level => (
                          <option key={level} value={level}>{level}</option>
                        ))}
                      </select>
                    )}
                    
                    <div className="flex items-center gap-2 justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateCartItem(item.cartId, { quantity: Math.max(1, item.quantity - 1) })}
                          className="bg-gray-200 p-1 rounded"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => updateCartItem(item.cartId, { quantity: item.quantity + 1 })}
                          className="bg-gray-200 p-1 rounded"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <span className="font-bold">KSh {item.price * item.quantity}</span>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="border-t pt-4">
                <div className="flex justify-between text-xl font-bold mb-4">
                  <span>Total:</span>
                  <span>KSh {cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)}</span>
                </div>
                <button
                  onClick={placeOrder}
                  disabled={processingPayment}
                  className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-400"
                >
                  {processingPayment ? 'Processing...' : 'Place Order & Pay'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerKiosk;