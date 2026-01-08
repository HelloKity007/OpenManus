// StateCollector - 收集浏览器状态信息

export class StateCollector {
  constructor(cdpController) {
    this.cdpController = cdpController;
  }

  /**
   * 收集当前状态
   */
  async getCurrentState(options = {}) {
    const {
      tabId,
      includeScreenshot = false,
      includeDom = false,
    } = options;

    // 如果没有指定 tabId，使用当前活动标签页
    const activeTabId = tabId || await this.getActiveTabId();

    return await this.collectState(activeTabId, {
      includeScreenshot,
      includeDom,
    });
  }

  /**
   * 收集指定标签页的状态
   */
  async collectState(tabId, options = {}) {
    const {
      includeScreenshot = false,
      includeDom = false,
    } = options;

    try {
      const tab = await chrome.tabs.get(tabId);

      const state = {
        tab_id: tabId,
        url: tab.url,
        title: tab.title,
        loading: tab.status === 'loading',
      };

      // 收集截图
      if (includeScreenshot) {
        try {
          state.screenshot = await this.cdpController.screenshot(tabId, false);
        } catch (error) {
          console.warn('[StateCollector] Failed to capture screenshot:', error);
        }
      }

      // 收集 DOM 信息
      if (includeDom) {
        try {
          const domData = await this.cdpController.getDOMSnapshot(tabId);
          state.interactive_elements = domData.interactiveElements;
          state.dom_snapshot = domData.snapshot;
        } catch (error) {
          console.warn('[StateCollector] Failed to capture DOM:', error);
        }
      }

      // 收集滚动位置
      try {
        const scrollPosition = await this.cdpController.evaluate(tabId, `
          ({
            x: window.scrollX,
            y: window.scrollY,
            maxX: document.documentElement.scrollWidth - window.innerWidth,
            maxY: document.documentElement.scrollHeight - window.innerHeight
          })
        `);
        state.scroll_position = scrollPosition;
      } catch (error) {
        console.warn('[StateCollector] Failed to get scroll position:', error);
      }

      return state;
    } catch (error) {
      console.error('[StateCollector] Failed to collect state:', error);
      throw error;
    }
  }

  /**
   * 获取活动标签页 ID
   */
  async getActiveTabId() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) {
      throw new Error('No active tab found');
    }
    return tab.id;
  }
}
