# OpenManus 浏览器操作员 - 快速开始

## 🚀 快速开始指南

本指南帮助您快速设置和使用 OpenManus 浏览器操作员功能。

## ⚙️ 前置要求

- Chrome 或 Edge 浏览器（版本 88+）
- OpenManus 服务器运行中
- Python 3.8+

## 📦 安装步骤

### 1. 安装浏览器扩展

1. 打开 Chrome 浏览器，访问 `chrome://extensions/`

2. 启用右上角的"开发者模式"开关

3. 点击"加载已解压的扩展程序"按钮

4. 选择 `OpenManus/browser_extension` 目录

5. 确认扩展已成功安装，浏览器工具栏会出现 OpenManus 图标

### 2. 启动 OpenManus 服务器

确保 OpenManus 服务器包含浏览器连接器路由：

```python
# 在你的 FastAPI 应用中添加路由
from fastapi import FastAPI
from app.browser_connector.routes import router as browser_connector_router

app = FastAPI()
app.include_router(browser_connector_router)
```

启动服务器：

```bash
cd OpenManus
uvicorn main:app --host 0.0.0.0 --port 8000
```

### 3. 配置扩展连接

1. 点击浏览器工具栏中的 OpenManus 图标

2. 在弹出窗口中输入：
   - **服务器地址**：`wss://localhost:8000/browser_connector/ws`
   - **认证令牌**：您的 JWT 令牌（从 OpenManus 获取）

3. 点击"连接"按钮

4. 连接成功后，状态指示器会变为绿色

## 🎯 使用示例

### 示例 1：使用本地浏览器工具

```python
from app.browser_connector import LocalBrowserConnectorTool

# 创建工具实例
browser_tool = LocalBrowserConnectorTool()
browser_tool.extension_id = "your_extension_id"

# 导航到网页
result = await browser_tool.execute(
    action="navigate",
    task_id="task_001",
    parameters={"url": "https://www.example.com"}
)

print(result.output)

# 点击元素
result = await browser_tool.execute(
    action="click",
    task_id="task_001",
    parameters={"selector": "#login-button"}
)

# 输入文本
result = await browser_tool.execute(
    action="input",
    task_id="task_001",
    parameters={
        "selector": "#username",
        "text": "user@example.com"
    }
)
```

### 示例 2：集成到 Agent

```python
from app.agent.browser import BrowserAgent
from app.browser_connector import LocalBrowserConnectorTool
from app.tool import ToolCollection

# 创建包含本地浏览器工具的工具集合
tools = ToolCollection(
    LocalBrowserConnectorTool(),
    # 其他工具...
)

# 创建 Agent
agent = BrowserAgent(available_tools=tools)

# 执行任务
result = await agent.run("登录 LinkedIn 并搜索候选人")
```

## 🔍 验证安装

### 检查扩展状态

1. 访问 `chrome://extensions/`
2. 确认 OpenManus Browser Connector 已启用
3. 点击"服务工作线程"查看日志

### 检查服务器连接

访问 `http://localhost:8000/browser_connector/status`

应该返回：
```json
{
  "active_connections": 1,
  "extensions": ["chrome_extension_id"]
}
```

### 测试简单操作

在扩展弹窗中，如果显示"已连接"状态，说明基础架构工作正常。

## 🐛 故障排除

### 问题 1：扩展无法加载

**症状**：Chrome 显示"无法加载扩展"错误

**解决方案**：
1. 检查 `manifest.json` 语法是否正确
2. 确保所有引用的文件存在
3. 查看 Chrome 扩展页面的错误详情

### 问题 2：无法连接到服务器

**症状**：点击"连接"后显示连接失败

**解决方案**：
1. 确认服务器正在运行：`curl http://localhost:8000/browser_connector/status`
2. 检查 WebSocket URL 是否正确（应使用 `wss://` 或 `ws://`）
3. 查看浏览器控制台错误信息
4. 检查防火墙或代理设置

### 问题 3：认证失败

**症状**：连接后立即断开，提示认证错误

**解决方案**：
1. 确认认证令牌有效
2. 检查服务器端 JWT 验证逻辑
3. 查看服务器日志了解详细错误

### 问题 4：操作无响应

**症状**：发送操作指令后没有响应

**解决方案**：
1. 检查扩展后台脚本日志（chrome://extensions/ -> 服务工作线程）
2. 确认标签页已正确附加 CDP 调试器
3. 查看 WebSocket 消息是否正常收发（Network 面板 -> WS）

## 📊 监控和调试

### 查看扩展日志

1. 打开 `chrome://extensions/`
2. 找到 OpenManus Browser Connector
3. 点击"服务工作线程"链接
4. 在控制台查看日志输出

### 查看 WebSocket 消息

1. 打开 Chrome DevTools（F12）
2. 切换到 Network 标签
3. 点击 WS 过滤器
4. 选择 WebSocket 连接
5. 查看 Messages 标签

### 查看服务器日志

```bash
# 启动服务器时启用详细日志
uvicorn main:app --log-level debug
```

## 📚 进一步学习

- [通信协议文档](./protocol.md)
- [浏览器扩展 README](../../browser_extension/README.md)
- [实施进度文档](./implementation_status.md)
- [设计文档](../../.qoder/quests/feature-research-analysis.md)

## 💡 最佳实践

1. **定期检查连接状态**：扩展会自动重连，但建议定期查看状态
2. **及时清理任务**：完成的任务应及时清理，释放资源
3. **监控日志**：定期查看日志，及早发现问题
4. **备份配置**：保存服务器地址等配置，方便重新连接

## 🔒 安全建议

1. **使用 WSS**：生产环境务必使用 WSS（加密 WebSocket）
2. **保护令牌**：不要在代码中硬编码认证令牌
3. **限制权限**：扩展仅请求必要的 Chrome API 权限
4. **定期更新**：及时更新扩展和服务器到最新版本

## 🤝 获取帮助

如遇到问题：
1. 查看本文档的故障排除部分
2. 查看 GitHub Issues
3. 加入社区讨论

---

**最后更新**：2026-01-08
