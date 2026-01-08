// AuthorizationHandler - 处理任务授权请求

export class AuthorizationHandler {
  constructor() {
    this.pendingAuthorizations = new Map(); // taskId -> authorization_data
  }

  /**
   * 请求用户授权
   */
  async requestAuthorization(authData) {
    const { taskId, description, sites, operationType, riskLevel } = authData;

    // 保存授权请求
    this.pendingAuthorizations.set(taskId, authData);

    // 显示通知
    await this.showAuthNotification(taskId, description, sites, riskLevel);

    // 如果风险等级低，可以考虑自动授权
    if (riskLevel === 'low') {
      // 这里可以根据用户设置决定是否自动授权
      // 暂时保留手动授权
    }
  }

  /**
   * 显示授权通知
   */
  async showAuthNotification(taskId, description, sites, riskLevel) {
    const riskEmoji = {
      low: '✅',
      medium: '⚠️',
      high: '🚨',
    };

    const emoji = riskEmoji[riskLevel] || '❓';

    await chrome.notifications.create(`auth_${taskId}`, {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/icon128.png'),
      title: `${emoji} OpenManus 任务授权`,
      message: `${description}\n\n将访问: ${sites.join(', ')}`,
      buttons: [
        { title: '授权' },
        { title: '拒绝' },
      ],
      priority: 2,
      requireInteraction: true,
    });

    // 监听通知按钮点击
    chrome.notifications.onButtonClicked.addListener(
      this.handleNotificationButtonClick.bind(this)
    );
  }

  /**
   * 处理通知按钮点击
   */
  async handleNotificationButtonClick(notificationId, buttonIndex) {
    if (!notificationId.startsWith('auth_')) {
      return;
    }

    const taskId = notificationId.replace('auth_', '');
    const authorized = buttonIndex === 0; // 0 = 授权, 1 = 拒绝

    // 发送授权响应
    await chrome.runtime.sendMessage({
      type: 'authorize_task',
      payload: {
        taskId,
        authorized,
        userNote: '',
      },
    });

    // 清除通知
    await chrome.notifications.clear(notificationId);

    // 移除待处理的授权
    this.pendingAuthorizations.delete(taskId);
  }

  /**
   * 获取待处理的授权
   */
  getPendingAuthorizations() {
    return Array.from(this.pendingAuthorizations.values());
  }
}
