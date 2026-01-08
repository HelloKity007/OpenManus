# OpenManus 浏览器扩展

OpenManus Browser Connector - 将您的浏览器连接到 OpenManus AI，实现智能自动化。

## 功能特性

- 🔗 **本地浏览器连接** - 通过 WebSocket 连接到 OpenManus 服务器
- 🔐 **会话保持** - 利用浏览器已登录的会话，无需重新认证
- 🤖 **智能自动化** - 执行复杂的浏览器自动化任务
- 👁️ **透明可控** - 实时查看 AI 操作，随时接管或终止
- 🛡️ **安全保护** - JWT 认证，加密通信，用户授权机制

## 安装方法

### 开发模式安装

1. 克隆项目仓库
```bash
git clone https://github.com/yourusername/OpenManus.git
cd OpenManus/browser_extension
```

2. 打开 Chrome 浏览器，访问 `chrome://extensions/`

3. 启用"开发者模式"（右上角开关）

4. 点击"加载已解压的扩展程序"

5. 选择 `browser_extension` 目录

## 使用方法

### 1. 配置连接

1. 点击浏览器工具栏中的 OpenManus 图标
2. 输入 OpenManus 服务器地址（例如：`wss://localhost:8000/browser_connector/ws`）
3. 输入认证令牌
4. 点击"连接"按钮

### 2. 授权任务

当 OpenManus 需要在您的浏览器中执行任务时：

1. 扩展会显示授权通知
2. 查看任务描述和将要访问的网站
3. 点击"授权"批准，或点击"拒绝"取消

### 3. 监控任务

- 在扩展弹窗中查看活动任务列表
- 查看任务执行状态
- 随时暂停、恢复或取消任务

## 项目结构

```
browser_extension/
├── manifest.json              # 扩展清单文件
├── background/
│   ├── background.js          # 后台服务工作者
│   └── modules/
│       ├── connectionManager.js    # WebSocket 连接管理
│       ├── cdpController.js        # Chrome DevTools Protocol 控制
│       ├── taskExecutor.js         # 任务执行器
│       ├── stateCollector.js       # 状态收集器
│       └── authorizationHandler.js # 授权处理器
├── popup/
│   ├── popup.html             # 弹窗界面
│   ├── popup.css              # 弹窗样式
│   └── popup.js               # 弹窗脚本
└── icons/                     # 图标资源
```

## 技术栈

- **Manifest V3** - Chrome 扩展 API v3
- **WebSocket (WSS)** - 实时双向通信
- **Chrome DevTools Protocol (CDP)** - 浏览器控制
- **ES6 Modules** - 模块化开发

## 开发指南

### 本地开发

1. 安装依赖（如需要）
```bash
npm install
```

2. 修改代码后，在 Chrome 扩展页面点击"重新加载"按钮

3. 查看控制台日志
   - 背景脚本日志：`chrome://extensions/` -> 点击"服务工作线程"
   - 弹窗日志：右键点击扩展图标 -> "检查弹出窗口"

### 调试技巧

- 使用 `console.log` 输出调试信息
- 在 `background.js` 中设置断点
- 使用 Chrome DevTools 的 Sources 面板
- 查看 WebSocket 消息：Network 面板 -> WS 过滤器

## API 文档

详细的通信协议文档请参考：[docs/browser_operator/protocol.md](../../docs/browser_operator/protocol.md)

## 安全说明

- 扩展仅在用户授权后执行操作
- 不会存储或传输用户密码
- 所有通信使用 WSS 加密
- 操作日志本地存储，可随时查看和删除

## 常见问题

### Q: 为什么需要授权？
A: 为了保护您的隐私和安全，扩展需要您明确授权才能在浏览器中执行操作。

### Q: 扩展会访问我的密码吗？
A: 不会。扩展仅使用浏览器已有的登录会话（Cookie/Session），不会获取或传输密码。

### Q: 如何查看扩展做了什么？
A: 所有操作都会在专用标签页中可视化执行，并记录详细日志。

### Q: 如何终止任务？
A: 关闭任务标签页即可立即终止任务，或在扩展弹窗中点击"取消"按钮。

## 许可证

本项目采用 MIT 许可证。详见 [LICENSE](../../LICENSE) 文件。

## 贡献

欢迎提交 Issue 和 Pull Request！

## 支持

如有问题，请访问：
- GitHub Issues: https://github.com/yourusername/OpenManus/issues
- 文档: https://openmanus.readthedocs.io
