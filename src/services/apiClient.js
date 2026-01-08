import { loadBalancer } from './loadBalancer.js';

class SecureAPIClient {
  constructor() {
    this.sessionToken = null;
    this.requestTimeout = 5000;
    this.maxRetries = 3;
  }

  generateToken() {
    return 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + btoa(JSON.stringify({
      exp: Date.now() + 3600000,
      iat: Date.now()
    }));
  }

  async request(endpoint, options = {}) {
    const token = this.sessionToken || this.generateToken();
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.requestTimeout);

        const response = await loadBalancer.route(endpoint, {
          ...options.body,
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        clearTimeout(timeoutId);
        return response;
      } catch (error) {
        if (attempt === this.maxRetries) throw error;
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 100));
      }
    }
  }
}

export const apiClient = new SecureAPIClient();