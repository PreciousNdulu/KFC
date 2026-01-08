import React, { useState } from 'react';
import { Info } from 'lucide-react';

const SystemArchitectureInfo = ({ metrics }) => {
  const [showInfo, setShowInfo] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <button
        onClick={() => setShowInfo(!showInfo)}
        className="bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700"
      >
        <Info />
      </button>

      {showInfo && (
        <div className="absolute bottom-16 right-0 bg-white rounded-lg shadow-2xl p-6 w-96 max-h-96 overflow-y-auto">
          <h3 className="font-bold text-lg mb-3">Production 3-Tier Architecture</h3>
          
          <div className="space-y-4 text-sm">
            <div className="border-l-4 border-blue-500 pl-3">
              <p className="font-semibold">1. Presentation Tier</p>
              <p className="text-gray-600">React UI on each kiosk/display device</p>
              <p className="text-xs text-gray-500">• Client-side rendering • Session management • Input validation</p>
            </div>

            <div className="border-l-4 border-green-500 pl-3">
              <p className="font-semibold">2. Business Logic Tier</p>
              <p className="text-gray-600">Node.js/Python API servers with load balancing</p>
              <p className="text-xs text-gray-500">• RESTful APIs • WebSocket for real-time • Order processing • Payment gateway integration</p>
              {metrics && (
                <div className="mt-2 bg-gray-50 p-2 rounded text-xs">
                  {metrics.map(m => (
                    <div key={m.serverId} className="flex justify-between">
                      <span>{m.serverId}</span>
                      <span className={m.health === 'healthy' ? 'text-green-600' : 'text-red-600'}>
                        {m.health} ({m.requests} reqs)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-l-4 border-purple-500 pl-3">
              <p className="font-semibold">3. Data Tier</p>
              <p className="text-gray-600">PostgreSQL with master-replica setup</p>
              <p className="text-xs text-gray-500">• Primary DB (writes) • 2 Read replicas • Connection pooling • Redis cache layer</p>
            </div>

            <div className="border-t pt-3 mt-3">
              <p className="font-semibold mb-2">Key Features Implemented:</p>
              <ul className="list-disc pl-5 space-y-1 text-xs text-gray-700">
                <li><strong>Scalability:</strong> Horizontal scaling with load balancer, stateless API design</li>
                <li><strong>Reliability:</strong> Circuit breaker pattern, retry logic, health checks</li>
                <li><strong>Fault Tolerance:</strong> Database replication, graceful degradation</li>
                <li><strong>Performance:</strong> Redis caching, connection pooling, async operations</li>
                <li><strong>Security:</strong> JWT tokens, request timeouts, input validation</li>
                <li><strong>Real-time:</strong> WebSocket/SSE for live order updates across all interfaces</li>
              </ul>
            </div>

            <div className="bg-yellow-50 p-3 rounded border border-yellow-200">
              <p className="font-semibold text-xs mb-1">Data Flow Example:</p>
              <p className="text-xs text-gray-700">
                Customer places order → Load balancer routes to API server → Validates & processes payment → Writes to primary DB → Publishes to message queue → Kitchen display receives real-time update → Manager dashboard updates stats
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SystemArchitectureInfo;