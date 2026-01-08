import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, Server, Activity } from 'lucide-react';
import { loadBalancer } from './services/loadBalancer';
import CustomerKiosk from './components/CustomerKiosk';
import KitchenDisplay from './components/KitchenDisplay';
import ManagerDashboard from './components/ManagerDashboard';
import SystemArchitectureInfo from './components/SystemArchitectureInfo';

const KFCKioskSystem = () => {
  const [userRole, setUserRole] = useState('customer');
  const [systemMetrics, setSystemMetrics] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('connected');

  // Monitor system health
  useEffect(() => {
    const interval = setInterval(() => {
      const metrics = loadBalancer.getMetrics();
      setSystemMetrics(metrics);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // Simulate network health monitoring
  useEffect(() => {
    const interval = setInterval(() => {
      setConnectionStatus(Math.random() > 0.05 ? 'connected' : 'reconnecting');
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gray-100">
      {/* System Status Bar */}
      <div className={`${connectionStatus === 'connected' ? 'bg-green-600' : 'bg-yellow-600'} text-white px-4 py-1 text-sm`}>
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            {connectionStatus === 'connected' ? (
              <span className="flex items-center gap-1"><Wifi className="w-4 h-4" /> Connected</span>
            ) : (
              <span className="flex items-center gap-1"><WifiOff className="w-4 h-4" /> Reconnecting...</span>
            )}
            {systemMetrics && (
              <span className="flex items-center gap-1">
                <Server className="w-4 h-4" />
                {systemMetrics.filter(s => s.health === 'healthy').length}/{systemMetrics.length} servers healthy
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4" />
            <span>Real-time sync active</span>
          </div>
        </div>
      </div>

      {/* Role Selector */}
      <div className="bg-red-600 text-white p-4 shadow-lg">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold">KFC Digital Ordering System</h1>
          <div className="flex gap-2">
            <button
              onClick={() => setUserRole('customer')}
              className={`px-4 py-2 rounded ${userRole === 'customer' ? 'bg-white text-red-600' : 'bg-red-700'}`}
            >
              Customer Kiosk
            </button>
            <button
              onClick={() => setUserRole('kitchen')}
              className={`px-4 py-2 rounded ${userRole === 'kitchen' ? 'bg-white text-red-600' : 'bg-red-700'}`}
            >
              Kitchen Display
            </button>
            <button
              onClick={() => setUserRole('manager')}
              className={`px-4 py-2 rounded ${userRole === 'manager' ? 'bg-white text-red-600' : 'bg-red-700'}`}
            >
              Manager Dashboard
            </button>
          </div>
        </div>
      </div>

      {userRole === 'customer' && <CustomerKiosk />}
      {userRole === 'kitchen' && <KitchenDisplay />}
      {userRole === 'manager' && <ManagerDashboard />}

      <SystemArchitectureInfo metrics={systemMetrics} />
    </div>
  );
};

export default KFCKioskSystem;