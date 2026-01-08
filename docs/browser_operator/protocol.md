# OpenManus 浏览器连接器通信协议

## 1. 概述

本文档定义了 OpenManus 浏览器扩展与后端服务器之间的通信协议。通信基于 WebSocket（WSS）进行加密双向实时通信。

## 2. 连接建立

### 2.1 WebSocket 连接

- **协议**: WSS (WebSocket Secure)
- **端点**: `wss://{server_host}/browser_connector/ws`
- **认证**: JWT Token (在首次连接时通过 CONNECTION_INIT 消息发送)

### 2.2 连接流程

```
扩展 -> 服务器: WebSocket 连接请求
服务器 -> 扩展: 连接建立
扩展 -> 服务器: CONNECTION_INIT (包含 extension_id, version, auth_token)
服务器 -> 扩展: CONNECTION_ACK (包含 session_id) 或 CONNECTION_ERROR
```

## 3. 消息格式

所有消息使用 JSON 格式，包含以下基本字段：

```json
{
  "type": "MESSAGE_TYPE",
  "payload": {},
  "message_id": "unique_message_id",
  "timestamp": 1234567890
}
```

### 3.1 字段说明

| 字段 | 类型 | 必需 | 说明 |
|------|------|------|------|
| type | string | 是 | 消息类型（见下文） |
| payload | object | 是 | 消息负载，根据类型不同而不同 |
| message_id | string | 是 | 唯一消息ID，用于关联请求和响应 |
| timestamp | integer | 是 | Unix 时间戳（毫秒） |

## 4. 消息类型定义

### 4.1 连接管理消息

#### CONNECTION_INIT（扩展 -> 服务器）

初始化连接，发送扩展信息和认证令牌。

```json
{
  "type": "CONNECTION_INIT",
  "payload": {
    "extension_id": "chrome_extension_id",
    "version": "1.0.0",
    "browser_info": {
      "name": "Chrome",
      "version": "120.0.0"
    },
    "auth_token": "jwt_token_here"
  },
  "message_id": "msg_001",
  "timestamp": 1234567890
}
```

#### CONNECTION_ACK（服务器 -> 扩展）

确认连接建立成功。

```json
{
  "type": "CONNECTION_ACK",
  "payload": {
    "session_id": "session_uuid",
    "server_version": "1.0.0",
    "capabilities": ["cdp_control", "state_sync", "authorization"]
  },
  "message_id": "msg_001",
  "timestamp": 1234567891
}
```

#### CONNECTION_ERROR（服务器 -> 扩展）

连接建立失败。

```json
{
  "type": "CONNECTION_ERROR",
  "payload": {
    "error_code": "AUTH_FAILED",
    "error_message": "Invalid authentication token",
    "retry_after": 5000
  },
  "message_id": "msg_001",
  "timestamp": 1234567891
}
```

#### HEARTBEAT（双向）

保持连接活跃的心跳消息。

```json
{
  "type": "HEARTBEAT",
  "payload": {},
  "message_id": "msg_heartbeat_001",
  "timestamp": 1234567890
}
```

#### HEARTBEAT_ACK（双向）

心跳响应。

```json
{
  "type": "HEARTBEAT_ACK",
  "payload": {},
  "message_id": "msg_heartbeat_001",
  "timestamp": 1234567891
}
```

### 4.2 授权消息

#### AUTH_REQUEST（服务器 -> 扩展）

请求用户授权执行任务。

```json
{
  "type": "AUTH_REQUEST",
  "payload": {
    "task_id": "task_uuid",
    "task_description": "使用您的 LinkedIn 账户搜索候选人信息",
    "required_sites": [
      "linkedin.com",
      "crunchbase.com"
    ],
    "operation_type": "read",
    "risk_level": "medium",
    "estimated_duration": 300
  },
  "message_id": "msg_002",
  "timestamp": 1234567890
}
```

**字段说明**：
- `operation_type`: "read" | "write" | "modify"
- `risk_level`: "low" | "medium" | "high"
- `estimated_duration`: 预计执行时间（秒）

#### AUTH_RESPONSE（扩展 -> 服务器）

用户授权响应。

```json
{
  "type": "AUTH_RESPONSE",
  "payload": {
    "task_id": "task_uuid",
    "authorized": true,
    "user_note": "用户可选备注",
    "remember_choice": false
  },
  "message_id": "msg_002",
  "timestamp": 1234567891
}
```

### 4.3 浏览器操作消息

#### ACTION_COMMAND（服务器 -> 扩展）

发送浏览器操作指令。

```json
{
  "type": "ACTION_COMMAND",
  "payload": {
    "task_id": "task_uuid",
    "sequence_id": 1,
    "action": "navigate",
    "parameters": {
      "url": "https://www.linkedin.com"
    },
    "timeout": 30000
  },
  "message_id": "msg_003",
  "timestamp": 1234567890
}
```

**支持的 action 类型**：
- `navigate`: 导航到指定 URL
- `click`: 点击元素
- `input`: 输入文本
- `scroll`: 滚动页面
- `wait`: 等待
- `screenshot`: 截图
- `extract`: 提取内容
- `evaluate`: 执行 JavaScript

#### ACTION_RESULT（扩展 -> 服务器）

操作执行结果。

```json
{
  "type": "ACTION_RESULT",
  "payload": {
    "task_id": "task_uuid",
    "sequence_id": 1,
    "status": "success",
    "output": {
      "url": "https://www.linkedin.com",
      "title": "LinkedIn"
    },
    "error": null,
    "execution_time": 1250
  },
  "message_id": "msg_003",
  "timestamp": 1234567892
}
```

**status 值**：
- `success`: 成功
- `error`: 失败
- `timeout`: 超时
- `cancelled`: 取消

### 4.4 状态同步消息

#### STATE_UPDATE（扩展 -> 服务器）

主动上报浏览器状态变化。

```json
{
  "type": "STATE_UPDATE",
  "payload": {
    "task_id": "task_uuid",
    "tab_id": "tab_123",
    "url": "https://www.linkedin.com/search",
    "title": "LinkedIn Search Results",
    "screenshot": "base64_encoded_image",
    "dom_snapshot": {
      "interactive_elements": [
        {
          "index": 0,
          "tag": "button",
          "text": "Search",
          "selector": "#search-btn"
        }
      ]
    },
    "scroll_position": {
      "x": 0,
      "y": 500
    },
    "loading": false
  },
  "message_id": "msg_004",
  "timestamp": 1234567890
}
```

#### STATE_REQUEST（服务器 -> 扩展）

请求获取当前浏览器状态。

```json
{
  "type": "STATE_REQUEST",
  "payload": {
    "task_id": "task_uuid",
    "include_screenshot": true,
    "include_dom": true
  },
  "message_id": "msg_005",
  "timestamp": 1234567890
}
```

### 4.5 日志消息

#### LOG_EVENT（扩展 -> 服务器）

发送日志事件。

```json
{
  "type": "LOG_EVENT",
  "payload": {
    "task_id": "task_uuid",
    "level": "info",
    "message": "Navigated to LinkedIn homepage",
    "context": {
      "url": "https://www.linkedin.com",
      "action": "navigate"
    },
    "screenshot": "base64_encoded_image_optional"
  },
  "message_id": "msg_006",
  "timestamp": 1234567890
}
```

**level 值**：
- `debug`: 调试信息
- `info`: 一般信息
- `warning`: 警告
- `error`: 错误

### 4.6 任务完成消息

#### TASK_COMPLETE（扩展 -> 服务器）

通知任务执行完成。

```json
{
  "type": "TASK_COMPLETE",
  "payload": {
    "task_id": "task_uuid",
    "status": "success",
    "result": {
      "extracted_data": {
        "profiles": [...]
      }
    },
    "artifacts": [
      {
        "type": "screenshot",
        "url": "data:image/png;base64,..."
      }
    ],
    "execution_summary": {
      "total_actions": 15,
      "execution_time": 45000,
      "errors": 0
    }
  },
  "message_id": "msg_007",
  "timestamp": 1234567890
}
```

#### TASK_ERROR（扩展 -> 服务器）

通知任务执行失败。

```json
{
  "type": "TASK_ERROR",
  "payload": {
    "task_id": "task_uuid",
    "error_code": "SESSION_EXPIRED",
    "error_message": "User session expired, please login again",
    "partial_result": {},
    "failed_at_sequence": 5
  },
  "message_id": "msg_008",
  "timestamp": 1234567890
}
```

### 4.7 任务控制消息

#### TASK_PAUSE（服务器 -> 扩展）

暂停任务执行。

```json
{
  "type": "TASK_PAUSE",
  "payload": {
    "task_id": "task_uuid",
    "reason": "User intervention required"
  },
  "message_id": "msg_009",
  "timestamp": 1234567890
}
```

#### TASK_RESUME（服务器 -> 扩展）

恢复任务执行。

```json
{
  "type": "TASK_RESUME",
  "payload": {
    "task_id": "task_uuid"
  },
  "message_id": "msg_010",
  "timestamp": 1234567890
}
```

#### TASK_CANCEL（双向）

取消任务执行。

```json
{
  "type": "TASK_CANCEL",
  "payload": {
    "task_id": "task_uuid",
    "reason": "User cancelled"
  },
  "message_id": "msg_011",
  "timestamp": 1234567890
}
```

## 5. 错误代码

| 错误代码 | 说明 |
|---------|------|
| AUTH_FAILED | 认证失败 |
| INVALID_MESSAGE | 无效消息格式 |
| TASK_NOT_FOUND | 任务不存在 |
| SESSION_EXPIRED | 会话过期 |
| PERMISSION_DENIED | 权限不足 |
| TIMEOUT | 操作超时 |
| NETWORK_ERROR | 网络错误 |
| BROWSER_ERROR | 浏览器错误 |
| CAPTCHA_DETECTED | 检测到验证码 |
| ELEMENT_NOT_FOUND | 元素未找到 |

## 6. 安全考虑

### 6.1 传输安全

- 所有通信必须使用 WSS（WebSocket Secure）
- TLS 1.3 或更高版本
- 证书验证

### 6.2 认证安全

- JWT Token 使用 HS256 或 RS256 签名
- Token 有效期：24 小时
- 定期刷新 Token

### 6.3 数据安全

- 敏感数据（如密码）不传输
- 截图数据使用 JPEG 压缩，质量 80%
- DOM 快照仅传输必要信息

## 7. 性能优化

### 7.1 消息压缩

- 大于 1KB 的消息使用 gzip 压缩
- 截图使用 JPEG 格式，质量 80%

### 7.2 批量处理

- 相邻的同类操作可以批量发送
- 减少往返次数

### 7.3 心跳机制

- 心跳间隔：30 秒
- 心跳超时：10 秒
- 超时重连：最多 3 次

## 8. 版本兼容

协议版本号：`1.0.0`

遵循语义化版本控制：
- 主版本号：不兼容的 API 修改
- 次版本号：向下兼容的功能性新增
- 修订号：向下兼容的问题修正
