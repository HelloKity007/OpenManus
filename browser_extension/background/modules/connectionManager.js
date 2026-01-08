// ConnectionManager - 管理与 OpenManus 服务器的 WebSocket 连接

export class ConnectionManager {
  constructor() {
    this.ws = null;
    this.serverUrl = null;
    this.sessionId = null;
    this.connected = false;
    this.reconnecting = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 3;
    this.heartbeatInterval = null;
    this.heartbeatTimeout = null;
    this.messageId = 0;
    this.pendingResponses = new Map(); // message_id -> { resolve, reject, timeout }
    this.eventHandlers = {
      connected: [],
      disconnected: [],
      message: [],
      error: [],
    };
  }

  /**
   * 连接到服务器
   * @param {string} serverUrl - WebSocket 服务器 URL
   * @param {object} initData - 初始化数据（extension_id, version, authToken）
   */
  async connect(serverUrl, initData) {
    if (this.connected) {
      console.warn('[ConnectionManager] Already connected');
      return;
    }

    this.serverUrl = serverUrl;
    this.reconnecting = false;
    this.reconnectAttempts = 0;

    return new Promise((resolve, reject) => {
      try {
        // 确保使用 WSS 协议
        const wsUrl = serverUrl.replace(/^http/, 'ws');
        console.log('[ConnectionManager] Connecting to:', wsUrl);

        this.ws = new WebSocket(wsUrl);

        // 连接打开
        this.ws.onopen = () => {
          console.log('[ConnectionManager] WebSocket opened');

          // 发送初始化消息
          this.sendInit(initData)
            .then(() => {
              this.connected = true;
              this.startHeartbeat();
              this.emit('connected');
              resolve();
            })
            .catch(error => {
              console.error('[ConnectionManager] Initialization failed:', error);
              this.ws.close();
              reject(error);
            });
        };

        // 接收消息
        this.ws.onmessage = event => {
          this.handleMessage(event.data);
        };

        // 连接关闭
        this.ws.onclose = event => {
          console.log('[ConnectionManager] WebSocket closed:', event.code, event.reason);
          this.handleDisconnect();
        };

        // 连接错误
        this.ws.onerror = error => {
          console.error('[ConnectionManager] WebSocket error:', error);
          this.emit('error', error);
          reject(error);
        };
      } catch (error) {
        console.error('[ConnectionManager] Failed to create WebSocket:', error);
        reject(error);
      }
    });
  }

  /**
   * 发送初始化消息
   */
  async sendInit(initData) {
    const message = {
      type: 'CONNECTION_INIT',
      payload: {
        extension_id: initData.extensionId,
        version: initData.version,
        browser_info: {
          name: this.getBrowserName(),
          version: this.getBrowserVersion(),
        },
        auth_token: initData.authToken,
      },
      message_id: this.generateMessageId(),
      timestamp: Date.now(),
    };

    return this.sendAndWaitResponse(message, 'CONNECTION_ACK', 10000);
  }

  /**
   * 断开连接
   */
  async disconnect() {
    if (this.ws) {
      this.stopHeartbeat();
      this.ws.close();
      this.ws = null;
    }

    this.connected = false;
    this.sessionId = null;
    this.pendingResponses.clear();
  }

  /**
   * 发送消息
   */
  async send(message) {
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket is not connected');
    }

    // 添加默认字段
    if (!message.message_id) {
      message.message_id = this.generateMessageId();
    }
    if (!message.timestamp) {
      message.timestamp = Date.now();
    }

    const messageStr = JSON.stringify(message);
    this.ws.send(messageStr);

    console.log('[ConnectionManager] Sent message:', message.type, message.message_id);
  }

  /**
   * 发送消息并等待特定类型的响应
   */
  async sendAndWaitResponse(message, expectedType, timeout = 30000) {
    await this.send(message);

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        this.pendingResponses.delete(message.message_id);
        reject(new Error(`Response timeout for message ${message.message_id}`));
      }, timeout);

      this.pendingResponses.set(message.message_id, {
        expectedType,
        resolve,
        reject,
        timeout: timeoutId,
      });
    });
  }

  /**
   * 处理接收到的消息
   */
  handleMessage(data) {
    try {
      const message = JSON.parse(data);
      console.log('[ConnectionManager] Received message:', message.type, message.message_id);

      // 检查是否是等待的响应
      const pending = this.pendingResponses.get(message.message_id);
      if (pending) {
        clearTimeout(pending.timeout);
        this.pendingResponses.delete(message.message_id);

        if (message.type === pending.expectedType) {
          pending.resolve(message.payload);
        } else if (message.type.endsWith('_ERROR')) {
          pending.reject(new Error(message.payload.error_message || 'Unknown error'));
        } else {
          pending.reject(new Error(`Unexpected response type: ${message.type}`));
        }
        return;
      }

      // 处理特殊消息类型
      if (message.type === 'CONNECTION_ACK') {
        this.sessionId = message.payload.session_id;
        console.log('[ConnectionManager] Session ID:', this.sessionId);
      }

      // 分发消息给监听器
      this.emit('message', message);
    } catch (error) {
      console.error('[ConnectionManager] Failed to parse message:', error);
    }
  }

  /**
   * 处理断开连接
   */
  handleDisconnect() {
    this.connected = false;
    this.stopHeartbeat();

    // 拒绝所有待处理的响应
    for (const [messageId, pending] of this.pendingResponses.entries()) {
      clearTimeout(pending.timeout);
      pending.reject(new Error('Connection closed'));
    }
    this.pendingResponses.clear();

    this.emit('disconnected');

    // 尝试重连
    if (!this.reconnecting && this.reconnectAttempts < this.maxReconnectAttempts) {
      this.attemptReconnect();
    }
  }

  /**
   * 尝试重连
   */
  async attemptReconnect() {
    this.reconnecting = true;
    this.reconnectAttempts++;

    console.log(
      `[ConnectionManager] Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`
    );

    // 延迟重连
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts - 1), 10000);
    await new Promise(resolve => setTimeout(resolve, delay));

    try {
      // 获取保存的连接信息
      const storage = await chrome.storage.local.get(['serverUrl', 'authToken']);
      if (storage.serverUrl && storage.authToken) {
        await this.connect(storage.serverUrl, {
          extensionId: chrome.runtime.id,
          version: chrome.runtime.getManifest().version,
          authToken: storage.authToken,
        });

        // 重连成功
        this.reconnectAttempts = 0;
        console.log('[ConnectionManager] Reconnected successfully');
      }
    } catch (error) {
      console.error('[ConnectionManager] Reconnection failed:', error);

      // 如果还有重试次数，继续尝试
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        await this.attemptReconnect();
      } else {
        console.error('[ConnectionManager] Max reconnection attempts reached');
      }
    } finally {
      this.reconnecting = false;
    }
  }

  /**
   * 启动心跳
   */
  startHeartbeat() {
    this.stopHeartbeat();

    // 每 30 秒发送一次心跳
    this.heartbeatInterval = setInterval(() => {
      this.sendHeartbeat();
    }, 30000);
  }

  /**
   * 停止心跳
   */
  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout);
      this.heartbeatTimeout = null;
    }
  }

  /**
   * 发送心跳
   */
  async sendHeartbeat() {
    try {
      await this.send({
        type: 'HEARTBEAT',
        payload: {},
      });

      // 设置心跳超时
      this.heartbeatTimeout = setTimeout(() => {
        console.warn('[ConnectionManager] Heartbeat timeout');
        this.ws?.close();
      }, 10000);
    } catch (error) {
      console.error('[ConnectionManager] Failed to send heartbeat:', error);
    }
  }

  /**
   * 生成消息 ID
   */
  generateMessageId() {
    return `msg_${Date.now()}_${++this.messageId}`;
  }

  /**
   * 获取浏览器名称
   */
  getBrowserName() {
    const userAgent = navigator.userAgent;
    if (userAgent.includes('Edg')) return 'Edge';
    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari')) return 'Safari';
    return 'Unknown';
  }

  /**
   * 获取浏览器版本
   */
  getBrowserVersion() {
    const userAgent = navigator.userAgent;
    const match = userAgent.match(/(Chrome|Edg|Firefox|Safari)\/(\d+\.\d+)/);
    return match ? match[2] : 'Unknown';
  }

  /**
   * 事件监听
   */
  on(event, handler) {
    if (this.eventHandlers[event]) {
      this.eventHandlers[event].push(handler);
    }
  }

  /**
   * 移除事件监听
   */
  off(event, handler) {
    if (this.eventHandlers[event]) {
      const index = this.eventHandlers[event].indexOf(handler);
      if (index !== -1) {
        this.eventHandlers[event].splice(index, 1);
      }
    }
  }

  /**
   * 触发事件
   */
  emit(event, ...args) {
    if (this.eventHandlers[event]) {
      for (const handler of this.eventHandlers[event]) {
        try {
          handler(...args);
        } catch (error) {
          console.error(`[ConnectionManager] Error in ${event} handler:`, error);
        }
      }
    }
  }
}
