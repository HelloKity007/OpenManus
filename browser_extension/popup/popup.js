// Popup Script - 管理扩展弹窗界面

let currentStatus = {
  connected: false,
  activeTasks: [],
  serverUrl: null,
};

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
  console.log('[Popup] Initializing...');

  // 加载保存的连接配置
  await loadSavedConfig();

  // 获取当前状态
  await updateStatus();

  // 设置事件监听器
  setupEventListeners();

  // 定期更新状态
  setInterval(updateStatus, 2000);
});

// 加载保存的配置
async function loadSavedConfig() {
  const storage = await chrome.storage.local.get(['serverUrl']);

  if (storage.serverUrl) {
    document.getElementById('serverUrl').value = storage.serverUrl;
  }
}

// 设置事件监听器
function setupEventListeners() {
  // 连接表单提交
  document.getElementById('connectForm').addEventListener('submit', async e => {
    e.preventDefault();
    await handleConnect();
  });

  // 断开连接按钮
  document.getElementById('disconnectBtn').addEventListener('click', async () => {
    await handleDisconnect();
  });

  // 链接点击
  document.getElementById('settingsLink').addEventListener('click', e => {
    e.preventDefault();
    // TODO: 打开设置页面
    console.log('Open settings');
  });

  document.getElementById('helpLink').addEventListener('click', e => {
    e.preventDefault();
    chrome.tabs.create({ url: 'https://openmanus.readthedocs.io' });
  });

  document.getElementById('aboutLink').addEventListener('click', e => {
    e.preventDefault();
    // TODO: 打开关于页面
    console.log('Open about');
  });
}

// 处理连接
async function handleConnect() {
  const serverUrl = document.getElementById('serverUrl').value.trim();
  const authToken = document.getElementById('authToken').value.trim();

  if (!serverUrl || !authToken) {
    showError('请填写服务器地址和认证令牌');
    return;
  }

  // 禁用按钮
  const connectBtn = document.getElementById('connectBtn');
  connectBtn.disabled = true;
  connectBtn.textContent = '连接中...';

  try {
    // 发送连接请求到 background script
    const response = await chrome.runtime.sendMessage({
      type: 'connect',
      payload: {
        serverUrl,
        authToken,
      },
    });

    if (response.success) {
      showSuccess('连接成功！');
      await updateStatus();
    } else {
      showError(response.error || '连接失败');
    }
  } catch (error) {
    console.error('[Popup] Connect error:', error);
    showError(error.message || '连接失败');
  } finally {
    connectBtn.disabled = false;
    connectBtn.textContent = '连接';
  }
}

// 处理断开连接
async function handleDisconnect() {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'disconnect',
    });

    if (response.success) {
      showSuccess('已断开连接');
      await updateStatus();
    }
  } catch (error) {
    console.error('[Popup] Disconnect error:', error);
    showError('断开连接失败');
  }
}

// 更新状态
async function updateStatus() {
  try {
    const status = await chrome.runtime.sendMessage({
      type: 'get_status',
    });

    currentStatus = status;
    updateUI(status);
  } catch (error) {
    console.error('[Popup] Failed to get status:', error);
  }
}

// 更新界面
function updateUI(status) {
  const { connected, activeTasks, serverUrl } = status;

  // 更新状态指示器
  const statusIndicator = document.getElementById('statusIndicator');
  const statusText = document.getElementById('statusText');

  if (connected) {
    statusIndicator.classList.add('connected');
    statusText.textContent = '已连接';

    // 显示连接信息，隐藏连接表单
    document.getElementById('connectionSection').style.display = 'none';
    document.getElementById('statusSection').style.display = 'block';

    // 更新连接信息
    document.getElementById('connectedServer').textContent = serverUrl || '-';
    document.getElementById('activeTasks').textContent = activeTasks.length;

    // 显示任务列表
    if (activeTasks.length > 0) {
      document.getElementById('tasksSection').style.display = 'block';
      updateTasksList(activeTasks);
    } else {
      document.getElementById('tasksSection').style.display = 'none';
    }
  } else {
    statusIndicator.classList.remove('connected');
    statusText.textContent = '未连接';

    // 显示连接表单，隐藏连接信息
    document.getElementById('connectionSection').style.display = 'block';
    document.getElementById('statusSection').style.display = 'none';
    document.getElementById('tasksSection').style.display = 'none';
  }
}

// 更新任务列表
function updateTasksList(tasks) {
  const tasksList = document.getElementById('tasksList');

  if (tasks.length === 0) {
    tasksList.innerHTML = '<p style="color: #999; text-align: center;">暂无活动任务</p>';
    return;
  }

  tasksList.innerHTML = tasks
    .map(
      task => `
    <div class="task-item">
      <div class="task-header">
        <span class="task-id">${task.id.substring(0, 8)}...</span>
        <span class="task-status ${task.status}">${getStatusText(task.status)}</span>
      </div>
      <div class="task-description">${task.description || '执行中...'}</div>
      <div class="task-actions">
        ${
          task.status === 'executing'
            ? '<button onclick="pauseTask(\'' + task.id + '\')">暂停</button>'
            : ''
        }
        ${
          task.status === 'paused'
            ? '<button onclick="resumeTask(\'' + task.id + '\')">恢复</button>'
            : ''
        }
        <button onclick="cancelTask('${task.id}')">取消</button>
      </div>
    </div>
  `
    )
    .join('');
}

// 获取状态文本
function getStatusText(status) {
  const statusMap = {
    waiting_authorization: '等待授权',
    executing: '执行中',
    paused: '已暂停',
    completed: '已完成',
    failed: '失败',
  };
  return statusMap[status] || status;
}

// 暂停任务
window.pauseTask = async taskId => {
  // TODO: 实现暂停任务逻辑
  console.log('Pause task:', taskId);
};

// 恢复任务
window.resumeTask = async taskId => {
  // TODO: 实现恢复任务逻辑
  console.log('Resume task:', taskId);
};

// 取消任务
window.cancelTask = async taskId => {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'cancel_task',
      payload: {
        taskId,
        reason: 'User cancelled from popup',
      },
    });

    if (response.success) {
      showSuccess('任务已取消');
      await updateStatus();
    }
  } catch (error) {
    console.error('[Popup] Cancel task error:', error);
    showError('取消任务失败');
  }
};

// 显示成功消息
function showSuccess(message) {
  // 简单实现，可以改进为 toast 通知
  alert(message);
}

// 显示错误消息
function showError(message) {
  alert('错误: ' + message);
}
