// OpenManus Browser Connector - Background Service Worker
// 负责管理与后端服务器的 WebSocket 连接和任务协调

import { ConnectionManager } from './modules/connectionManager.js';
import { TaskExecutor } from './modules/taskExecutor.js';
import { CDPController } from './modules/cdpController.js';
import { StateCollector } from './modules/stateCollector.js';
import { AuthorizationHandler } from './modules/authorizationHandler.js';

// 全局状态
const state = {
  connectionManager: null,
  taskExecutor: null,
  cdpController: null,
  stateCollector: null,
  authHandler: null,
  connected: false,
  currentTasks: new Map(), // task_id -> task_info
};

// 初始化扩展
async function initialize() {
  console.log('[OpenManus] Initializing browser connector...');

  try {
    // 创建各个模块实例
    state.connectionManager = new ConnectionManager();
    state.cdpController = new CDPController();
    state.stateCollector = new StateCollector(state.cdpController);
    state.authHandler = new AuthorizationHandler();
    state.taskExecutor = new TaskExecutor(
      state.cdpController,
      state.stateCollector,
      state.connectionManager
    );

    // 设置消息处理器
    setupMessageHandlers();

    // 设置连接事件监听
    setupConnectionListeners();

    // 尝试恢复之前的连接配置
    await restoreConnection();

    console.log('[OpenManus] Initialization complete');
  } catch (error) {
    console.error('[OpenManus] Initialization failed:', error);
  }
}

// 设置消息处理器
function setupMessageHandlers() {
  // 监听来自 popup 的消息
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message, sender)
      .then(sendResponse)
      .catch(error => {
        console.error('[OpenManus] Message handling error:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true; // 表示异步响应
  });

  // 监听来自服务器的消息
  state.connectionManager?.on('message', handleServerMessage);
}

// 处理来自 popup 或 content script 的消息
async function handleMessage(message, sender) {
  console.log('[OpenManus] Received message:', message.type);

  switch (message.type) {
    case 'connect':
      return await handleConnect(message.payload);

    case 'disconnect':
      return await handleDisconnect();

    case 'get_status':
      return getConnectionStatus();

    case 'authorize_task':
      return await handleTaskAuthorization(message.payload);

    case 'cancel_task':
      return await handleTaskCancellation(message.payload);

    default:
      throw new Error(`Unknown message type: ${message.type}`);
  }
}

// 处理连接请求
async function handleConnect(payload) {
  const { serverUrl, authToken } = payload;

  if (!serverUrl || !authToken) {
    throw new Error('Server URL and auth token are required');
  }

  try {
    // 保存连接配置
    await chrome.storage.local.set({
      serverUrl,
      authToken,
      lastConnected: Date.now(),
    });

    // 建立 WebSocket 连接
    await state.connectionManager.connect(serverUrl, {
      extensionId: chrome.runtime.id,
      version: chrome.runtime.getManifest().version,
      authToken,
    });

    state.connected = true;
    updateBadge('connected');

    return {
      success: true,
      message: 'Connected to OpenManus server',
    };
  } catch (error) {
    state.connected = false;
    updateBadge('error');
    throw error;
  }
}

// 处理断开连接
async function handleDisconnect() {
  await state.connectionManager?.disconnect();
  state.connected = false;
  updateBadge('disconnected');

  return {
    success: true,
    message: 'Disconnected from server',
  };
}

// 获取连接状态
function getConnectionStatus() {
  return {
    connected: state.connected,
    activeTasks: Array.from(state.currentTasks.values()),
    serverUrl: state.connectionManager?.serverUrl || null,
  };
}

// 处理任务授权
async function handleTaskAuthorization(payload) {
  const { taskId, authorized, userNote } = payload;

  // 发送授权响应到服务器
  await state.connectionManager.send({
    type: 'AUTH_RESPONSE',
    payload: {
      task_id: taskId,
      authorized,
      user_note: userNote || '',
      remember_choice: false,
    },
  });

  if (authorized) {
    console.log(`[OpenManus] Task ${taskId} authorized`);
  } else {
    console.log(`[OpenManus] Task ${taskId} denied`);
    state.currentTasks.delete(taskId);
  }

  return { success: true };
}

// 处理任务取消
async function handleTaskCancellation(payload) {
  const { taskId, reason } = payload;

  await state.taskExecutor.cancelTask(taskId);

  // 通知服务器
  await state.connectionManager.send({
    type: 'TASK_CANCEL',
    payload: {
      task_id: taskId,
      reason: reason || 'User cancelled',
    },
  });

  state.currentTasks.delete(taskId);

  return { success: true };
}

// 设置连接事件监听
function setupConnectionListeners() {
  state.connectionManager?.on('connected', () => {
    console.log('[OpenManus] WebSocket connected');
    state.connected = true;
    updateBadge('connected');
  });

  state.connectionManager?.on('disconnected', () => {
    console.log('[OpenManus] WebSocket disconnected');
    state.connected = false;
    updateBadge('disconnected');
  });

  state.connectionManager?.on('error', error => {
    console.error('[OpenManus] Connection error:', error);
    updateBadge('error');
  });
}

// 处理来自服务器的消息
async function handleServerMessage(message) {
  console.log('[OpenManus] Server message:', message.type);

  try {
    switch (message.type) {
      case 'CONNECTION_ACK':
        await handleConnectionAck(message.payload);
        break;

      case 'AUTH_REQUEST':
        await handleAuthRequest(message.payload);
        break;

      case 'ACTION_COMMAND':
        await handleActionCommand(message.payload);
        break;

      case 'STATE_REQUEST':
        await handleStateRequest(message.payload);
        break;

      case 'TASK_PAUSE':
        await handleTaskPause(message.payload);
        break;

      case 'TASK_RESUME':
        await handleTaskResume(message.payload);
        break;

      case 'TASK_CANCEL':
        await handleTaskCancel(message.payload);
        break;

      case 'HEARTBEAT':
        await handleHeartbeat(message);
        break;

      default:
        console.warn('[OpenManus] Unknown message type:', message.type);
    }
  } catch (error) {
    console.error('[OpenManus] Error handling server message:', error);
  }
}

// 处理连接确认
async function handleConnectionAck(payload) {
  console.log('[OpenManus] Connection acknowledged:', payload.session_id);
  await chrome.storage.local.set({ sessionId: payload.session_id });
}

// 处理授权请求
async function handleAuthRequest(payload) {
  const {
    task_id,
    task_description,
    required_sites,
    operation_type,
    risk_level,
    estimated_duration,
  } = payload;

  // 记录任务信息
  state.currentTasks.set(task_id, {
    id: task_id,
    description: task_description,
    sites: required_sites,
    operationType: operation_type,
    riskLevel: risk_level,
    estimatedDuration: estimated_duration,
    status: 'waiting_authorization',
    createdAt: Date.now(),
  });

  // 显示授权通知/弹窗
  await state.authHandler.requestAuthorization({
    taskId: task_id,
    description: task_description,
    sites: required_sites,
    operationType: operation_type,
    riskLevel: risk_level,
  });
}

// 处理操作指令
async function handleActionCommand(payload) {
  const { task_id, sequence_id, action, parameters, timeout } = payload;

  // 更新任务状态
  const task = state.currentTasks.get(task_id);
  if (task) {
    task.status = 'executing';
    task.currentSequence = sequence_id;
  }

  try {
    // 执行操作
    const result = await state.taskExecutor.executeAction({
      taskId: task_id,
      sequenceId: sequence_id,
      action,
      parameters,
      timeout: timeout || 30000,
    });

    // 发送结果到服务器
    await state.connectionManager.send({
      type: 'ACTION_RESULT',
      payload: {
        task_id,
        sequence_id,
        status: 'success',
        output: result,
        error: null,
        execution_time: result.executionTime || 0,
      },
    });
  } catch (error) {
    console.error('[OpenManus] Action execution failed:', error);

    // 发送错误结果
    await state.connectionManager.send({
      type: 'ACTION_RESULT',
      payload: {
        task_id,
        sequence_id,
        status: 'error',
        output: null,
        error: error.message,
        execution_time: 0,
      },
    });
  }
}

// 处理状态请求
async function handleStateRequest(payload) {
  const { task_id, include_screenshot, include_dom } = payload;

  try {
    const state_data = await state.stateCollector.getCurrentState({
      includeScreenshot: include_screenshot,
      includeDom: include_dom,
    });

    // 发送状态更新
    await state.connectionManager.send({
      type: 'STATE_UPDATE',
      payload: {
        task_id,
        ...state_data,
      },
    });
  } catch (error) {
    console.error('[OpenManus] Failed to collect state:', error);
  }
}

// 处理任务暂停
async function handleTaskPause(payload) {
  const { task_id } = payload;
  await state.taskExecutor.pauseTask(task_id);

  const task = state.currentTasks.get(task_id);
  if (task) {
    task.status = 'paused';
  }
}

// 处理任务恢复
async function handleTaskResume(payload) {
  const { task_id } = payload;
  await state.taskExecutor.resumeTask(task_id);

  const task = state.currentTasks.get(task_id);
  if (task) {
    task.status = 'executing';
  }
}

// 处理任务取消
async function handleTaskCancel(payload) {
  const { task_id } = payload;
  await state.taskExecutor.cancelTask(task_id);
  state.currentTasks.delete(task_id);
}

// 处理心跳
async function handleHeartbeat(message) {
  // 发送心跳响应
  await state.connectionManager.send({
    type: 'HEARTBEAT_ACK',
    payload: {},
    message_id: message.message_id,
  });
}

// 恢复之前的连接
async function restoreConnection() {
  try {
    const storage = await chrome.storage.local.get([
      'serverUrl',
      'authToken',
      'lastConnected',
    ]);

    if (storage.serverUrl && storage.authToken) {
      // 如果最后连接时间在 24 小时内，尝试自动重连
      const lastConnected = storage.lastConnected || 0;
      const hoursSinceLastConnect = (Date.now() - lastConnected) / (1000 * 60 * 60);

      if (hoursSinceLastConnect < 24) {
        console.log('[OpenManus] Attempting to restore connection...');
        await handleConnect({
          serverUrl: storage.serverUrl,
          authToken: storage.authToken,
        });
      }
    }
  } catch (error) {
    console.warn('[OpenManus] Failed to restore connection:', error);
  }
}

// 更新扩展图标徽章
function updateBadge(status) {
  const badges = {
    connected: { text: '●', color: '#4CAF50' }, // 绿色
    disconnected: { text: '○', color: '#9E9E9E' }, // 灰色
    error: { text: '!', color: '#F44336' }, // 红色
    active: { text: '▶', color: '#2196F3' }, // 蓝色
  };

  const badge = badges[status] || badges.disconnected;

  chrome.action.setBadgeText({ text: badge.text });
  chrome.action.setBadgeBackgroundColor({ color: badge.color });
}

// 监听扩展安装/更新
chrome.runtime.onInstalled.addListener(details => {
  console.log('[OpenManus] Extension installed/updated:', details.reason);

  if (details.reason === 'install') {
    // 首次安装，打开欢迎页面
    chrome.tabs.create({ url: 'welcome/welcome.html' });
  }

  // 初始化徽章
  updateBadge('disconnected');
});

// 启动初始化
initialize();
