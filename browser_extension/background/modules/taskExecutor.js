// TaskExecutor - 执行浏览器自动化任务

export class TaskExecutor {
  constructor(cdpController, stateCollector, connectionManager) {
    this.cdpController = cdpController;
    this.stateCollector = stateCollector;
    this.connectionManager = connectionManager;
    this.activeTasks = new Map(); // taskId -> { tabId, status, ... }
  }

  /**
   * 执行单个操作
   */
  async executeAction({ taskId, sequenceId, action, parameters, timeout }) {
    const startTime = Date.now();
    let tabId = await this.getOrCreateTaskTab(taskId);

    console.log(`[TaskExecutor] Executing action: ${action} for task ${taskId}`);

    try {
      let result;

      switch (action) {
        case 'navigate':
          result = await this.executeNavigate(tabId, parameters);
          break;

        case 'click':
          result = await this.executeClick(tabId, parameters);
          break;

        case 'input':
          result = await this.executeInput(tabId, parameters);
          break;

        case 'scroll':
          result = await this.executeScroll(tabId, parameters);
          break;

        case 'wait':
          result = await this.executeWait(tabId, parameters);
          break;

        case 'screenshot':
          result = await this.executeScreenshot(tabId, parameters);
          break;

        case 'extract':
          result = await this.executeExtract(tabId, parameters);
          break;

        case 'evaluate':
          result = await this.executeEvaluate(tabId, parameters);
          break;

        default:
          throw new Error(`Unknown action: ${action}`);
      }

      const executionTime = Date.now() - startTime;

      // 记录日志
      await this.logAction(taskId, action, parameters, result, executionTime);

      return {
        ...result,
        executionTime,
      };
    } catch (error) {
      console.error(`[TaskExecutor] Action ${action} failed:`, error);

      // 记录错误日志
      await this.logError(taskId, action, parameters, error);

      throw error;
    }
  }

  /**
   * 导航到 URL
   */
  async executeNavigate(tabId, parameters) {
    const { url } = parameters;

    if (!url) {
      throw new Error('URL is required for navigate action');
    }

    const result = await this.cdpController.navigate(tabId, url);

    // 收集页面状态
    const state = await this.stateCollector.collectState(tabId, {
      includeScreenshot: true,
      includeDom: false,
    });

    return {
      url: result.url,
      title: result.title,
      screenshot: state.screenshot,
    };
  }

  /**
   * 点击元素
   */
  async executeClick(tabId, parameters) {
    const { selector, index } = parameters;

    if (!selector && index === undefined) {
      throw new Error('Either selector or index is required for click action');
    }

    let actualSelector = selector;

    // 如果提供了索引，从 DOM 快照中获取选择器
    if (index !== undefined) {
      const state = await this.stateCollector.collectState(tabId, {
        includeScreenshot: false,
        includeDom: true,
      });

      const element = state.interactiveElements?.[index];
      if (!element) {
        throw new Error(`Element at index ${index} not found`);
      }

      // 构建选择器
      actualSelector = this.buildSelector(element);
    }

    const result = await this.cdpController.click(tabId, actualSelector);

    // 等待一小段时间让页面响应
    await new Promise(resolve => setTimeout(resolve, 500));

    return result;
  }

  /**
   * 输入文本
   */
  async executeInput(tabId, parameters) {
    const { selector, index, text } = parameters;

    if (!text) {
      throw new Error('Text is required for input action');
    }

    let actualSelector = selector;

    if (index !== undefined) {
      const state = await this.stateCollector.collectState(tabId, {
        includeScreenshot: false,
        includeDom: true,
      });

      const element = state.interactiveElements?.[index];
      if (!element) {
        throw new Error(`Element at index ${index} not found`);
      }

      actualSelector = this.buildSelector(element);
    }

    const result = await this.cdpController.input(tabId, actualSelector, text);

    return result;
  }

  /**
   * 滚动页面
   */
  async executeScroll(tabId, parameters) {
    const { x = 0, y = 0, direction, amount } = parameters;

    let scrollX = x;
    let scrollY = y;

    if (direction) {
      const scrollAmount = amount || 500;
      switch (direction) {
        case 'down':
          scrollY = scrollAmount;
          break;
        case 'up':
          scrollY = -scrollAmount;
          break;
        case 'left':
          scrollX = -scrollAmount;
          break;
        case 'right':
          scrollX = scrollAmount;
          break;
      }
    }

    const result = await this.cdpController.scroll(tabId, scrollX, scrollY);

    return result;
  }

  /**
   * 等待
   */
  async executeWait(tabId, parameters) {
    const { duration = 1000, selector } = parameters;

    if (selector) {
      // 等待元素出现
      await this.waitForElement(tabId, selector, duration);
    } else {
      // 等待固定时间
      await new Promise(resolve => setTimeout(resolve, duration));
    }

    return { success: true, duration };
  }

  /**
   * 等待元素出现
   */
  async waitForElement(tabId, selector, timeout) {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      try {
        const nodeId = await this.cdpController.querySelector(tabId, selector);
        if (nodeId) {
          return true;
        }
      } catch (error) {
        // 忽略错误，继续等待
      }

      await new Promise(resolve => setTimeout(resolve, 100));
    }

    throw new Error(`Element ${selector} not found within ${timeout}ms`);
  }

  /**
   * 截图
   */
  async executeScreenshot(tabId, parameters) {
    const { fullPage = false } = parameters;

    const screenshot = await this.cdpController.screenshot(tabId, fullPage);

    return {
      screenshot,
      format: 'jpeg',
      quality: 80,
    };
  }

  /**
   * 提取内容
   */
  async executeExtract(tabId, parameters) {
    const { selector, attribute, multiple = false } = parameters;

    if (!selector) {
      throw new Error('Selector is required for extract action');
    }

    let expression;
    if (multiple) {
      expression = `
        Array.from(document.querySelectorAll('${selector}')).map(el => ({
          text: el.textContent?.trim() || '',
          html: el.innerHTML,
          ${attribute ? `${attribute}: el.getAttribute('${attribute}')` : ''}
        }))
      `;
    } else {
      expression = `
        (() => {
          const el = document.querySelector('${selector}');
          if (!el) return null;
          return {
            text: el.textContent?.trim() || '',
            html: el.innerHTML,
            ${attribute ? `${attribute}: el.getAttribute('${attribute}')` : ''}
          };
        })()
      `;
    }

    const result = await this.cdpController.evaluate(tabId, expression);

    return {
      extracted: result,
      selector,
      multiple,
    };
  }

  /**
   * 执行 JavaScript
   */
  async executeEvaluate(tabId, parameters) {
    const { expression } = parameters;

    if (!expression) {
      throw new Error('Expression is required for evaluate action');
    }

    const result = await this.cdpController.evaluate(tabId, expression);

    return {
      result,
      expression,
    };
  }

  /**
   * 获取或创建任务标签页
   */
  async getOrCreateTaskTab(taskId) {
    const task = this.activeTasks.get(taskId);

    if (task && task.tabId) {
      // 检查标签页是否仍然存在
      try {
        await chrome.tabs.get(task.tabId);
        return task.tabId;
      } catch (error) {
        // 标签页已关闭，创建新的
      }
    }

    // 创建新标签页
    const tab = await chrome.tabs.create({
      url: 'about:blank',
      active: false,
    });

    // 附加 CDP 调试器
    await this.cdpController.attach(tab.id);

    // 记录任务信息
    this.activeTasks.set(taskId, {
      tabId: tab.id,
      status: 'active',
      createdAt: Date.now(),
    });

    // 设置标签页组
    await this.setupTaskTabGroup(taskId, tab.id);

    return tab.id;
  }

  /**
   * 设置任务标签页组
   */
  async setupTaskTabGroup(taskId, tabId) {
    try {
      const group = await chrome.tabs.group({
        tabIds: [tabId],
      });

      await chrome.tabGroups.update(group, {
        title: `🤖 OpenManus - Task ${taskId.substring(0, 8)}`,
        color: 'blue',
      });
    } catch (error) {
      console.warn('[TaskExecutor] Failed to setup tab group:', error);
    }
  }

  /**
   * 构建元素选择器
   */
  buildSelector(element) {
    if (element.id) {
      return `#${element.id}`;
    }

    if (element.class) {
      const classes = element.class.split(' ').filter(c => c);
      if (classes.length > 0) {
        return `${element.tag}.${classes.join('.')}`;
      }
    }

    return element.tag;
  }

  /**
   * 记录操作日志
   */
  async logAction(taskId, action, parameters, result, executionTime) {
    await this.connectionManager.send({
      type: 'LOG_EVENT',
      payload: {
        task_id: taskId,
        level: 'info',
        message: `Executed ${action}`,
        context: {
          action,
          parameters,
          result,
          execution_time: executionTime,
        },
      },
    });
  }

  /**
   * 记录错误日志
   */
  async logError(taskId, action, parameters, error) {
    await this.connectionManager.send({
      type: 'LOG_EVENT',
      payload: {
        task_id: taskId,
        level: 'error',
        message: `Action ${action} failed: ${error.message}`,
        context: {
          action,
          parameters,
          error: error.message,
          stack: error.stack,
        },
      },
    });
  }

  /**
   * 暂停任务
   */
  async pauseTask(taskId) {
    const task = this.activeTasks.get(taskId);
    if (task) {
      task.status = 'paused';
    }
  }

  /**
   * 恢复任务
   */
  async resumeTask(taskId) {
    const task = this.activeTasks.get(taskId);
    if (task) {
      task.status = 'active';
    }
  }

  /**
   * 取消任务
   */
  async cancelTask(taskId) {
    const task = this.activeTasks.get(taskId);
    if (task && task.tabId) {
      try {
        // 分离调试器
        await this.cdpController.detach(task.tabId);

        // 关闭标签页
        await chrome.tabs.remove(task.tabId);
      } catch (error) {
        console.warn(`[TaskExecutor] Failed to cleanup task ${taskId}:`, error);
      }
    }

    this.activeTasks.delete(taskId);
  }
}
