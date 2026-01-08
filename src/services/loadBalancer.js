class BusinessLogicServer {
  constructor(serverId) {
    this.serverId = serverId;
    this.requestCount = 0;
    this.health = 'healthy';
    this.circuitBreaker = { state: 'CLOSED', failures: 0, threshold: 5 };
  }

  async handleRequest(endpoint, data) {
    this.requestCount++;
    
    if (this.circuitBreaker.state === 'OPEN') {
      throw new Error('Circuit breaker is OPEN');
    }

    try {
      await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 100));
      this.circuitBreaker.failures = 0;
      return { success: true, serverId: this.serverId };
    } catch (error) {
      this.circuitBreaker.failures++;
      if (this.circuitBreaker.failures >= this.circuitBreaker.threshold) {
        this.circuitBreaker.state = 'OPEN';
        setTimeout(() => {
          this.circuitBreaker.state = 'CLOSED';
          this.circuitBreaker.failures = 0;
        }, 30000);
      }
      throw error;
    }
  }

  getMetrics() {
    return {
      serverId: this.serverId,
      requests: this.requestCount,
      health: this.health,
      circuit: this.circuitBreaker.state
    };
  }
}

class LoadBalancer {
  constructor() {
    this.servers = [
      new BusinessLogicServer('API-1'),
      new BusinessLogicServer('API-2'),
      new BusinessLogicServer('API-3'),
    ];
    this.currentIndex = 0;
  }

  getNextServer() {
    let attempts = 0;
    while (attempts < this.servers.length) {
      const server = this.servers[this.currentIndex];
      this.currentIndex = (this.currentIndex + 1) % this.servers.length;
      
      if (server.health === 'healthy' && server.circuitBreaker.state !== 'OPEN') {
        return server;
      }
      attempts++;
    }
    throw new Error('No healthy servers available');
  }

  async route(endpoint, data) {
    const server = this.getNextServer();
    return await server.handleRequest(endpoint, data);
  }

  getMetrics() {
    return this.servers.map(s => s.getMetrics());
  }
}

export const loadBalancer = new LoadBalancer();