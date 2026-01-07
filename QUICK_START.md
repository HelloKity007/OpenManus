# OpenManus Docker 快速开始

## ✅ 构建成功！

Docker 镜像已成功构建完成：
- **镜像名称**: `openmanus:latest`
- **镜像大小**: 9.9GB
- **构建时间**: ~3 分钟（首次构建较长，后续利用缓存会更快）

## 🚀 快速启动

### 步骤 1: 准备配置文件

```bash
# 复制示例配置
cp config/config.example.toml config/config.toml

# 编辑配置文件，添加你的 API 密钥
nano config/config.toml  # 或使用 vim/其他编辑器
```

**最小配置示例**：
```toml
[llm]
model = "claude-3-7-sonnet-20250219"
base_url = "https://api.anthropic.com/v1/"
api_key = "YOUR_API_KEY_HERE"  # 替换为你的真实 API Key
max_tokens = 8192
temperature = 0.0
```

### 步骤 2: 启动容器

#### 方式一：使用 docker-compose（推荐）

```bash
# 启动容器（后台运行）
docker-compose up -d

# 查看日志
docker-compose logs -f

# 进入容器执行命令
docker-compose exec openmanus bash

# 在容器内运行 OpenManus
python main.py
```

#### 方式二：使用 docker run

```bash
# 交互式运行
docker run -it --rm \
  -v $(pwd)/config:/app/OpenManus/config \
  -v $(pwd)/workspace:/app/OpenManus/workspace \
  -v $(pwd)/logs:/app/OpenManus/logs \
  -p 8000:8000 \
  openmanus:latest

# 直接运行主程序
docker run -it --rm \
  -v $(pwd)/config:/app/OpenManus/config \
  -v $(pwd)/workspace:/app/OpenManus/workspace \
  openmanus:latest python main.py
```

### 步骤 3: 运行不同模式

在容器内可以运行以下命令：

```bash
# 主程序（标准 Agent）
python main.py

# MCP 工具版本
python run_mcp.py

# 多智能体版本
python run_flow.py
```

## 📁 目录说明

容器会自动挂载以下目录：

| 本地目录 | 容器目录 | 说明 |
|---------|---------|------|
| `./config` | `/app/OpenManus/config` | 配置文件目录 |
| `./workspace` | `/app/OpenManus/workspace` | 工作空间，存放生成的文件 |
| `./logs` | `/app/OpenManus/logs` | 日志文件目录 |

## 🔧 常用命令

```bash
# 查看运行中的容器
docker-compose ps

# 查看容器日志
docker-compose logs -f openmanus

# 停止容器
docker-compose down

# 重启容器
docker-compose restart

# 进入运行中的容器
docker-compose exec openmanus bash

# 清理容器和镜像
docker-compose down --rmi all

# 查看镜像信息
docker images openmanus:latest
```

## 💡 使用技巧

### 1. 修改启动命令

编辑 `docker-compose.yml` 中的 `command` 行：

```yaml
# 默认 bash（交互式）
command: ["bash"]

# 自动运行主程序
command: ["python", "main.py"]

# 运行 MCP 版本
command: ["python", "run_mcp.py"]
```

### 2. 资源限制

在 `docker-compose.yml` 中取消注释资源限制部分：

```yaml
deploy:
  resources:
    limits:
      cpus: '4'
      memory: 4G
```

### 3. 使用 GPU（如果有 NVIDIA GPU）

在 `docker-compose.yml` 中添加：

```yaml
deploy:
  resources:
    reservations:
      devices:
        - driver: nvidia
          count: 1
          capabilities: [gpu]
```

## 🐛 故障排除

### 问题 1: 配置文件未找到

**症状**: 启动时提示配置文件警告

**解决方案**:
```bash
# 确保配置文件存在
ls -la config/config.toml

# 如果不存在，复制示例文件
cp config/config.example.toml config/config.toml
```

### 问题 2: 权限问题

**症状**: 无法写入 workspace 或 logs 目录

**解决方案**:
```bash
# 创建目录并设置权限
mkdir -p workspace logs
chmod 777 workspace logs
```

### 问题 3: 端口冲突

**症状**: 端口 8000 已被占用

**解决方案**: 编辑 `docker-compose.yml`，修改端口映射：
```yaml
ports:
  - "8001:8000"  # 将本地端口改为 8001
```

## 📊 镜像优化建议

当前镜像包含完整的 PyTorch 和 CUDA 支持（9.9GB），如果不需要深度学习功能，可以考虑：

1. **移除 PyTorch**: 在 `requirements.txt` 中注释掉相关依赖
2. **使用 CPU 版本**: 安装 PyTorch CPU 版本而非 CUDA 版本
3. **按需安装**: 只安装项目实际需要的包

## 🔄 更新镜像

当代码或依赖更新后：

```bash
# 停止并删除旧容器
docker-compose down

# 重新构建镜像（无缓存）
docker-compose build --no-cache

# 或使用 docker build
docker build -t openmanus:latest --no-cache .

# 启动新容器
docker-compose up -d
```

## 📝 注意事项

1. **首次运行**: 首次构建耗时较长（约 3-5 分钟），后续利用缓存会快很多
2. **磁盘空间**: 确保至少有 15GB 可用磁盘空间
3. **网络**: 使用国内镜像源，下载速度较快
4. **API 密钥**: 务必配置正确的 API 密钥，否则无法正常运行
5. **数据持久化**: 重要数据请保存在挂载的目录中（config/workspace/logs）

## 🌐 支持的模型提供商

项目支持多种 LLM 提供商，可参考 `config/` 目录下的示例配置：

- **Anthropic Claude**: `config.example-model-anthropic.toml`
- **Azure OpenAI**: `config.example-model-azure.toml`
- **Google AI**: `config.example-model-google.toml`
- **Ollama（本地）**: `config.example-model-ollama.toml`

## 📞 获取帮助

如遇问题，可以：

1. 查看日志: `docker-compose logs -f`
2. 进入容器调试: `docker-compose exec openmanus bash`
3. 查看项目文档: [GitHub](https://github.com/FoundationAgents/OpenManus)
4. 加入社区: [Discord](https://discord.gg/DYn29wFk9z)

## ✨ 下一步

1. ✅ 配置 API 密钥
2. ✅ 启动容器
3. ✅ 运行 OpenManus
4. 🎯 开始你的 AI Agent 之旅！

---

**祝使用愉快！🚀**
