# OpenManus Docker 部署指南

本指南将帮助你使用 Docker 快速部署 OpenManus 项目。

## 📋 前置要求

- Docker Engine 20.10+
- Docker Compose 2.0+
- 至少 4GB 可用内存
- 至少 10GB 可用磁盘空间

## 🚀 快速开始

### 1. 准备配置文件

首先，需要创建配置文件并添加你的 API 密钥：

```bash
# 复制示例配置文件
cp config/config.example.toml config/config.toml

# 编辑配置文件，添加你的 API 密钥
nano config/config.toml  # 或使用其他编辑器
```

在 `config/config.toml` 中，至少需要配置以下内容：

```toml
[llm]
model = "claude-3-7-sonnet-20250219"       # 或其他模型
base_url = "https://api.anthropic.com/v1/" # API 端点
api_key = "YOUR_API_KEY"                   # 替换为你的 API 密钥
max_tokens = 8192
temperature = 0.0
```

### 2. 构建 Docker 镜像

```bash
# 使用 docker-compose 构建
docker-compose build

# 或直接使用 docker 构建
docker build -t openmanus:latest .
```

### 3. 启动容器

#### 方式一：使用 docker-compose（推荐）

```bash
# 启动容器（交互式模式）
docker-compose up -d

# 进入容器
docker-compose exec openmanus bash

# 在容器内运行 OpenManus
python main.py
```

#### 方式二：直接运行特定命令

编辑 `docker-compose.yml`，修改 `command` 行：

```yaml
# 运行主程序
command: ["python", "main.py"]

# 或运行 MCP 版本
command: ["python", "run_mcp.py"]

# 或运行多智能体版本
command: ["python", "run_flow.py"]
```

然后启动：

```bash
docker-compose up
```

#### 方式三：使用 docker run

```bash
# 交互式模式
docker run -it --rm \
  -v $(pwd)/config:/app/OpenManus/config \
  -v $(pwd)/workspace:/app/OpenManus/workspace \
  -p 8000:8000 \
  openmanus:latest

# 运行主程序
docker run -it --rm \
  -v $(pwd)/config:/app/OpenManus/config \
  -v $(pwd)/workspace:/app/OpenManus/workspace \
  openmanus:latest python main.py
```

## 📁 目录挂载说明

容器会自动挂载以下目录：

- `./config` → `/app/OpenManus/config` - 配置文件目录
- `./workspace` → `/app/OpenManus/workspace` - 工作空间目录
- `./logs` → `/app/OpenManus/logs` - 日志目录

这些目录的内容会在容器重启后保留。

## 🔧 常用命令

```bash
# 查看容器日志
docker-compose logs -f

# 停止容器
docker-compose down

# 重启容器
docker-compose restart

# 进入运行中的容器
docker-compose exec openmanus bash

# 查看容器状态
docker-compose ps

# 清理容器和镜像
docker-compose down --rmi all
```

## 🎯 运行不同模式

在容器内，你可以运行不同的 OpenManus 模式：

```bash
# 主程序（标准 Agent）
python main.py

# MCP 工具版本
python run_mcp.py

# 多智能体版本
python run_flow.py

# MCP 服务器
python run_mcp_server.py

# 沙箱模式
python sandbox_main.py
```

## 🌐 网络端口

- `8000` - MCP 服务器端口（如果使用 MCP 服务器模式）

如需修改端口映射，编辑 `docker-compose.yml` 中的 `ports` 配置。

## 🐛 故障排除

### 配置文件未找到

如果看到配置文件警告，请确保：
1. 已创建 `config/config.toml` 文件
2. 文件包含正确的 API 密钥配置
3. 文件路径正确挂载到容器

### 内存不足

如果遇到内存问题，可以在 `docker-compose.yml` 中取消注释资源限制部分并调整：

```yaml
deploy:
  resources:
    limits:
      cpus: '4'
      memory: 4G
```

### 浏览器自动化问题

如果需要使用 Playwright 浏览器自动化，Dockerfile 已经预装了 Chromium。
如果遇到问题，可以在容器内手动重新安装：

```bash
playwright install chromium
```

## 🔄 更新镜像

当代码更新后，需要重新构建镜像：

```bash
# 停止并删除旧容器
docker-compose down

# 重新构建
docker-compose build --no-cache

# 启动新容器
docker-compose up -d
```

## 📊 性能优化建议

1. **多阶段构建**：当前 Dockerfile 已优化，先复制依赖文件再复制代码
2. **使用 .dockerignore**：已配置，避免复制不必要的文件
3. **资源限制**：根据需要设置 CPU 和内存限制
4. **持久化存储**：重要数据存储在挂载的卷中

## 🔒 安全建议

1. **不要提交 config.toml**：该文件包含 API 密钥，已在 `.gitignore` 中
2. **使用环境变量**：敏感信息可以通过环境变量传递
3. **网络隔离**：生产环境建议使用自定义 Docker 网络
4. **定期更新**：保持基础镜像和依赖包最新

## 💡 高级配置

### 使用自定义网络

```bash
# 创建网络
docker network create openmanus-net

# 修改 docker-compose.yml
networks:
  default:
    external:
      name: openmanus-net
```

### 添加代理配置

在 `config/config.toml` 中添加浏览器代理：

```toml
[browser.proxy]
server = "http://proxy-server:port"
username = "proxy-username"
password = "proxy-password"
```

### 使用不同的 LLM 提供商

项目支持多种 LLM 提供商，可参考 `config/` 目录下的示例配置：
- `config.example-model-anthropic.toml` - Anthropic Claude
- `config.example-model-azure.toml` - Azure OpenAI
- `config.example-model-ollama.toml` - Ollama（本地部署）
- `config.example-model-google.toml` - Google AI

## 📞 获取帮助

- GitHub Issues: https://github.com/FoundationAgents/OpenManus/issues
- Discord: https://discord.gg/DYn29wFk9z
- Email: mannaandpoem@gmail.com

## 📝 许可证

MIT License
