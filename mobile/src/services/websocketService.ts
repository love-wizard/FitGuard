/**
 * WebSocket Client Service
 * 
 * This service provides WebSocket communication functionality for real-time
 * analysis, including connection management, message handling, and event emission.
 */

import { EventEmitter } from 'events';

export interface WebSocketMessage {
  type: string;
  data?: any;
  timestamp?: number;
  sessionId?: string;
}

export interface WebSocketConfig {
  url: string;
  protocols?: string[];
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
  heartbeatInterval?: number;
}

class WebSocketService extends EventEmitter {
  private ws: WebSocket | null = null;
  private config: WebSocketConfig;
  private isConnecting: boolean = false;
  private reconnectAttempts: number = 0;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private messageQueue: WebSocketMessage[] = [];
  private isConnected: boolean = false;
  
  constructor(config?: Partial<WebSocketConfig>) {
    super();
    
    this.config = {
      url: 'ws://localhost:8000/ws',
      protocols: [],
      reconnectInterval: 3000,
      maxReconnectAttempts: 5,
      heartbeatInterval: 30000,
      ...config,
    };
  }
  
  /**
   * Connect to WebSocket server
   */
  async connect(sessionId?: string): Promise<void> {
    if (this.isConnecting || this.isConnected) {
      console.warn('WebSocket already connecting or connected');
      return;
    }
    
    try {
      this.isConnecting = true;
      
      // Build WebSocket URL with session ID
      const url = sessionId 
        ? `${this.config.url}/session/${sessionId}`
        : this.config.url;
      
      console.log('Connecting to WebSocket:', url);
      
      // Create WebSocket connection
      this.ws = new WebSocket(url, this.config.protocols);
      
      // Set up event handlers
      this.setupEventHandlers();
      
      // Wait for connection to open
      await this.waitForConnection();
      
      this.isConnected = true;
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      
      // Start heartbeat
      this.startHeartbeat();
      
      // Process queued messages
      this.processMessageQueue();
      
      this.emit('connected', { sessionId });
      console.log('WebSocket connected successfully');
      
    } catch (error) {
      this.isConnecting = false;
      console.error('WebSocket connection failed:', error);
      this.emit('error', { type: 'connection_failed', error });
      
      // Attempt reconnection
      this.scheduleReconnect();
    }
  }
  
  /**
   * Disconnect from WebSocket server
   */
  async disconnect(): Promise<void> {
    console.log('Disconnecting WebSocket...');
    
    // Clear timers
    this.clearTimers();
    
    // Close WebSocket
    if (this.ws) {
      this.ws.close(1000, 'Client disconnecting');
      this.ws = null;
    }
    
    this.isConnected = false;
    this.isConnecting = false;
    this.reconnectAttempts = 0;
    
    this.emit('disconnected');
    console.log('WebSocket disconnected');
  }
  
  /**
   * Send message to WebSocket server
   */
  async sendMessage(message: WebSocketMessage): Promise<void> {
    if (!this.isConnected || !this.ws) {
      console.warn('WebSocket not connected, queuing message');
      this.messageQueue.push(message);
      return;
    }
    
    try {
      const messageStr = JSON.stringify({
        ...message,
        timestamp: Date.now(),
      });
      
      this.ws.send(messageStr);
      console.log('Message sent:', message.type);
      
    } catch (error) {
      console.error('Error sending message:', error);
      this.emit('error', { type: 'send_failed', error, message });
    }
  }
  
  /**
   * Send ping message
   */
  async ping(): Promise<void> {
    await this.sendMessage({
      type: 'ping',
      data: { timestamp: Date.now() },
    });
  }
  
  /**
   * Check if WebSocket is connected
   */
  isWebSocketConnected(): boolean {
    return this.isConnected && this.ws?.readyState === WebSocket.OPEN;
  }
  
  /**
   * Get connection state
   */
  getConnectionState(): string {
    if (!this.ws) return 'CLOSED';
    
    switch (this.ws.readyState) {
      case WebSocket.CONNECTING: return 'CONNECTING';
      case WebSocket.OPEN: return 'OPEN';
      case WebSocket.CLOSING: return 'CLOSING';
      case WebSocket.CLOSED: return 'CLOSED';
      default: return 'UNKNOWN';
    }
  }
  
  /**
   * Get queued message count
   */
  getQueuedMessageCount(): number {
    return this.messageQueue.length;
  }
  
  /**
   * Clear message queue
   */
  clearMessageQueue(): void {
    this.messageQueue = [];
  }
  
  // Private methods
  private setupEventHandlers(): void {
    if (!this.ws) return;
    
    this.ws.onopen = (event) => {
      console.log('WebSocket opened');
      this.isConnected = true;
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      
      this.emit('open', event);
    };
    
    this.ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        console.log('Message received:', message.type);
        
        // Handle different message types
        this.handleMessage(message);
        
        this.emit('message', message);
        
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
        this.emit('error', { type: 'parse_error', error, data: event.data });
      }
    };
    
    this.ws.onclose = (event) => {
      console.log('WebSocket closed:', event.code, event.reason);
      this.isConnected = false;
      this.isConnecting = false;
      
      this.clearTimers();
      
      this.emit('close', event);
      
      // Attempt reconnection if not intentionally closed
      if (event.code !== 1000) {
        this.scheduleReconnect();
      }
    };
    
    this.ws.onerror = (event) => {
      console.error('WebSocket error:', event);
      this.emit('error', { type: 'websocket_error', event });
    };
  }
  
  private handleMessage(message: WebSocketMessage): void {
    switch (message.type) {
      case 'analysis_result':
        this.emit('analysis_result', message.data);
        break;
        
      case 'error':
        this.emit('error', message.data);
        break;
        
      case 'warning':
        this.emit('warning', message.data);
        break;
        
      case 'pong':
        console.log('Received pong');
        break;
        
      case 'session_start':
        this.emit('session_start', message.data);
        break;
        
      case 'session_end':
        this.emit('session_end', message.data);
        break;
        
      default:
        console.log('Unknown message type:', message.type);
        this.emit('unknown_message', message);
    }
  }
  
  private async waitForConnection(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.ws) {
        reject(new Error('WebSocket not initialized'));
        return;
      }
      
      const timeout = setTimeout(() => {
        reject(new Error('Connection timeout'));
      }, 10000); // 10 second timeout
      
      this.ws.onopen = () => {
        clearTimeout(timeout);
        resolve();
      };
      
      this.ws.onerror = (error) => {
        clearTimeout(timeout);
        reject(error);
      };
    });
  }
  
  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.config.maxReconnectAttempts!) {
      console.error('Max reconnection attempts reached');
      this.emit('error', { type: 'max_reconnect_attempts' });
      return;
    }
    
    this.reconnectAttempts++;
    const delay = this.config.reconnectInterval! * this.reconnectAttempts;
    
    console.log(`Scheduling reconnection attempt ${this.reconnectAttempts} in ${delay}ms`);
    
    this.reconnectTimer = setTimeout(() => {
      console.log(`Reconnection attempt ${this.reconnectAttempts}`);
      this.connect().catch(error => {
        console.error('Reconnection failed:', error);
      });
    }, delay);
  }
  
  private startHeartbeat(): void {
    this.heartbeatTimer = setInterval(() => {
      if (this.isConnected) {
        this.ping().catch(error => {
          console.error('Heartbeat ping failed:', error);
        });
      }
    }, this.config.heartbeatInterval);
  }
  
  private clearTimers(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }
  
  private processMessageQueue(): void {
    while (this.messageQueue.length > 0 && this.isConnected) {
      const message = this.messageQueue.shift();
      if (message) {
        this.sendMessage(message).catch(error => {
          console.error('Error processing queued message:', error);
        });
      }
    }
  }
  
  /**
   * Update WebSocket configuration
   */
  updateConfig(newConfig: Partial<WebSocketConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
  
  /**
   * Get current configuration
   */
  getConfig(): WebSocketConfig {
    return { ...this.config };
  }
  
  /**
   * Reset reconnection attempts
   */
  resetReconnectionAttempts(): void {
    this.reconnectAttempts = 0;
  }
  
  /**
   * Get reconnection status
   */
  getReconnectionStatus(): {
    attempts: number;
    maxAttempts: number;
    isReconnecting: boolean;
  } {
    return {
      attempts: this.reconnectAttempts,
      maxAttempts: this.config.maxReconnectAttempts!,
      isReconnecting: this.reconnectTimer !== null,
    };
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();
export default websocketService;
