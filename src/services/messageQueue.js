class MessageQueue {
  constructor() {
    this.subscribers = {
      kitchen: [],
      manager: [],
      customer: []
    };
    this.messageLog = [];
  }

  subscribe(channel, callback) {
    if (!this.subscribers[channel]) {
      this.subscribers[channel] = [];
    }
    this.subscribers[channel].push(callback);
    
    return () => {
      this.subscribers[channel] = this.subscribers[channel].filter(cb => cb !== callback);
    };
  }

  publish(channel, message) {
    this.messageLog.push({ channel, message, timestamp: Date.now() });
    
    setTimeout(() => {
      if (this.subscribers[channel]) {
        this.subscribers[channel].forEach(callback => {
          try {
            callback(message);
          } catch (error) {
            console.error('Subscriber error:', error);
          }
        });
      }
    }, 10);
  }

  broadcast(message) {
    Object.keys(this.subscribers).forEach(channel => {
      this.publish(channel, message);
    });
  }
}

export const messageQueue = new MessageQueue();