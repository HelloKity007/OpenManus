// CDPController - 使用 Chrome DevTools Protocol 控制浏览器标签页

export class CDPController {
  constructor() {
    this.debugSessions = new Map(); // tabId -> debuggee
    this.commandCounter = 0;
  }

  /**
   * 附加到标签页
   */
  async attach(tabId) {
    if (this.debugSessions.has(tabId)) {
      console.warn(`[CDPController] Already attached to tab ${tabId}`);
      return;
    }

    const debuggee = { tabId };

    try {
      await chrome.debugger.attach(debuggee, '1.3');
      this.debugSessions.set(tabId, debuggee);
      console.log(`[CDPController] Attached to tab ${tabId}`);

      // 启用必要的 CDP 域
      await this.sendCommand(tabId, 'Page.enable');
      await this.sendCommand(tabId, 'Runtime.enable');
      await this.sendCommand(tabId, 'DOM.enable');
    } catch (error) {
      console.error(`[CDPController] Failed to attach to tab ${tabId}:`, error);
      throw error;
    }
  }

  /**
   * 分离标签页
   */
  async detach(tabId) {
    const debuggee = this.debugSessions.get(tabId);
    if (!debuggee) {
      return;
    }

    try {
      await chrome.debugger.detach(debuggee);
      this.debugSessions.delete(tabId);
      console.log(`[CDPController] Detached from tab ${tabId}`);
    } catch (error) {
      console.error(`[CDPController] Failed to detach from tab ${tabId}:`, error);
    }
  }

  /**
   * 发送 CDP 命令
   */
  async sendCommand(tabId, method, params = {}) {
    const debuggee = this.debugSessions.get(tabId);
    if (!debuggee) {
      throw new Error(`Not attached to tab ${tabId}`);
    }

    try {
      const result = await chrome.debugger.sendCommand(debuggee, method, params);
      return result;
    } catch (error) {
      console.error(`[CDPController] Command ${method} failed:`, error);
      throw error;
    }
  }

  /**
   * 导航到指定 URL
   */
  async navigate(tabId, url) {
    await this.sendCommand(tabId, 'Page.navigate', { url });

    // 等待页面加载
    await this.waitForLoad(tabId);

    return { url, title: await this.getTitle(tabId) };
  }

  /**
   * 等待页面加载完成
   */
  async waitForLoad(tabId, timeout = 30000) {
    const startTime = Date.now();

    return new Promise((resolve, reject) => {
      const checkLoad = async () => {
        try {
          const result = await this.sendCommand(tabId, 'Page.getFrameTree');
          if (result.frameTree.frame.url && result.frameTree.frame.url !== 'about:blank') {
            // 等待一小段时间确保 DOM 准备好
            setTimeout(resolve, 500);
            return;
          }
        } catch (error) {
          // 忽略错误，继续检查
        }

        if (Date.now() - startTime > timeout) {
          reject(new Error('Page load timeout'));
        } else {
          setTimeout(checkLoad, 100);
        }
      };

      checkLoad();
    });
  }

  /**
   * 获取页面标题
   */
  async getTitle(tabId) {
    try {
      const result = await this.sendCommand(tabId, 'Runtime.evaluate', {
        expression: 'document.title',
      });
      return result.result.value || '';
    } catch (error) {
      return '';
    }
  }

  /**
   * 执行 JavaScript
   */
  async evaluate(tabId, expression) {
    const result = await this.sendCommand(tabId, 'Runtime.evaluate', {
      expression,
      returnByValue: true,
    });

    if (result.exceptionDetails) {
      throw new Error(`JavaScript execution error: ${result.exceptionDetails.text}`);
    }

    return result.result.value;
  }

  /**
   * 点击元素
   */
  async click(tabId, selector) {
    // 查找元素
    const nodeId = await this.querySelector(tabId, selector);
    if (!nodeId) {
      throw new Error(`Element not found: ${selector}`);
    }

    // 获取元素的中心点坐标
    const box = await this.getBoxModel(tabId, nodeId);
    if (!box || !box.model) {
      throw new Error('Failed to get element box model');
    }

    // 计算中心点
    const { content } = box.model;
    const x = (content[0] + content[2] + content[4] + content[6]) / 4;
    const y = (content[1] + content[3] + content[5] + content[7]) / 4;

    // 模拟鼠标点击
    await this.sendCommand(tabId, 'Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x,
      y,
      button: 'left',
      clickCount: 1,
    });

    await this.sendCommand(tabId, 'Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x,
      y,
      button: 'left',
      clickCount: 1,
    });

    return { success: true, x, y };
  }

  /**
   * 输入文本
   */
  async input(tabId, selector, text) {
    // 先点击元素获得焦点
    await this.click(tabId, selector);

    // 清空现有内容
    await this.evaluate(tabId, `document.querySelector('${selector}').value = ''`);

    // 逐字符输入文本
    for (const char of text) {
      await this.sendCommand(tabId, 'Input.dispatchKeyEvent', {
        type: 'char',
        text: char,
      });
    }

    return { success: true, text };
  }

  /**
   * 滚动页面
   */
  async scroll(tabId, x = 0, y = 0) {
    await this.evaluate(tabId, `window.scrollBy(${x}, ${y})`);
    return { success: true, x, y };
  }

  /**
   * 截图
   */
  async screenshot(tabId, fullPage = false) {
    const result = await this.sendCommand(tabId, 'Page.captureScreenshot', {
      format: 'jpeg',
      quality: 80,
      captureBeyondViewport: fullPage,
    });

    return result.data; // Base64 encoded image
  }

  /**
   * 获取 DOM 快照
   */
  async getDOMSnapshot(tabId) {
    const result = await this.sendCommand(tabId, 'DOMSnapshot.captureSnapshot', {
      computedStyles: [],
    });

    // 解析快照，提取可交互元素
    const interactiveElements = this.parseInteractiveElements(result);

    return {
      snapshot: result,
      interactiveElements,
    };
  }

  /**
   * 查询选择器
   */
  async querySelector(tabId, selector) {
    // 获取根文档
    const doc = await this.sendCommand(tabId, 'DOM.getDocument');
    const rootNodeId = doc.root.nodeId;

    // 查询选择器
    const result = await this.sendCommand(tabId, 'DOM.querySelector', {
      nodeId: rootNodeId,
      selector,
    });

    return result.nodeId;
  }

  /**
   * 获取元素盒模型
   */
  async getBoxModel(tabId, nodeId) {
    try {
      return await this.sendCommand(tabId, 'DOM.getBoxModel', { nodeId });
    } catch (error) {
      return null;
    }
  }

  /**
   * 解析可交互元素
   */
  parseInteractiveElements(snapshot) {
    const elements = [];
    const { strings, documents } = snapshot;

    if (!documents || documents.length === 0) {
      return elements;
    }

    const doc = documents[0];
    const { nodes } = doc;

    // 遍历节点，查找可交互元素
    for (let i = 0; i < nodes.nodeName.length; i++) {
      const nodeName = strings[nodes.nodeName[i]];
      const nodeType = nodes.nodeType[i];

      // 只处理元素节点
      if (nodeType !== 1) continue;

      // 检查是否是可交互元素
      const isInteractive =
        nodeName === 'A' ||
        nodeName === 'BUTTON' ||
        nodeName === 'INPUT' ||
        nodeName === 'TEXTAREA' ||
        nodeName === 'SELECT';

      if (isInteractive) {
        const attributes = this.getNodeAttributes(i, nodes, strings);
        const text = this.getNodeText(i, nodes, strings);

        elements.push({
          index: elements.length,
          tag: nodeName.toLowerCase(),
          text: text || '',
          id: attributes.id || '',
          class: attributes.class || '',
          type: attributes.type || '',
        });
      }
    }

    return elements;
  }

  /**
   * 获取节点属性
   */
  getNodeAttributes(nodeIndex, nodes, strings) {
    const attributes = {};
    const attrIndices = nodes.attributes[nodeIndex];

    if (attrIndices) {
      for (let i = 0; i < attrIndices.length; i += 2) {
        const nameIndex = attrIndices[i];
        const valueIndex = attrIndices[i + 1];
        const name = strings[nameIndex];
        const value = strings[valueIndex];
        attributes[name] = value;
      }
    }

    return attributes;
  }

  /**
   * 获取节点文本
   */
  getNodeText(nodeIndex, nodes, strings) {
    // 简化处理，只获取第一个文本节点
    const textIndex = nodes.textValue?.[nodeIndex];
    if (textIndex !== undefined && textIndex !== -1) {
      return strings[textIndex];
    }
    return '';
  }

  /**
   * 清理所有会话
   */
  async cleanup() {
    const tabIds = Array.from(this.debugSessions.keys());
    for (const tabId of tabIds) {
      await this.detach(tabId);
    }
  }
}
