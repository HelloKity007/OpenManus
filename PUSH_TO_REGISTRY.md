# 推送 Docker 镜像到私有仓库指南

## 📋 概述

本文档说明如何将 OpenManus Docker 镜像推送到 PJNS 私有镜像仓库（192.168.11.202:15200）。

## 🚀 快速开始

### 方式 1: 使用自动化脚本（推荐）

```bash
# 赋予执行权限
chmod +x push_to_registry.sh

# 执行推送（使用默认配置）
./push_to_registry.sh

# 或指定参数
./push_to_registry.sh <NAS_IP> <REGISTRY_PORT> <IMAGE_NAME> <TAG>
```

### 方式 2: 一键命令

```bash
sudo cp /etc/docker/daemon.json /etc/docker/daemon.json.bak && \
sudo cp /tmp/daemon.json /etc/docker/daemon.json && \
sudo systemctl restart docker && \
sleep 5 && \
docker-compose up -d && \
sleep 3 && \
docker push 192.168.11.202:15200/openmanus:latest
```

## 📝 详细步骤说明

### 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| NAS_IP | 192.168.11.202 | 私有仓库服务器 IP |
| REGISTRY_PORT | 15200 | 私有仓库端口 |
| IMAGE_NAME | openmanus | 镜像名称 |
| TAG | latest | 镜像标签 |

### 步骤详解

#### 1. 配置 Docker 允许不安全的私有仓库

由于私有仓库使用 HTTP 而非 HTTPS，需要配置 Docker 允许不安全的仓库：

```bash
cat > /tmp/daemon.json << 'EOF'
{
  "dns": ["8.8.8.8", "8.8.4.4"],
  "insecure-registries": ["192.168.11.202:15200"]
}
EOF
```

#### 2. 备份并应用配置

```bash
# 备份原配置（如果存在）
sudo cp /etc/docker/daemon.json /etc/docker/daemon.json.bak

# 应用新配置
sudo cp /tmp/daemon.json /etc/docker/daemon.json
```

#### 3. 重启 Docker 服务

配置修改后必须重启 Docker 才能生效：

```bash
sudo systemctl restart docker
sleep 5  # 等待 Docker 完全启动
```

#### 4. 重启应用容器

Docker 重启后，需要重新启动应用容器：

```bash
docker-compose up -d
sleep 3  # 等待容器启动
```

#### 5. 给镜像打标签

为本地镜像打上私有仓库的标签：

```bash
docker tag openmanus:latest 192.168.11.202:15200/openmanus:latest
```

#### 6. 推送镜像

```bash
docker push 192.168.11.202:15200/openmanus:latest
```

推送进度示例：

```
The push refers to repository [192.168.11.202:15200/openmanus]
26dacb0baf49: Pushed
45a6f29b87e0: Pushed
81309f67e462: Pushing  5.368GB/8.685GB
...
```

## ✅ 验证

推送完成后，验证镜像是否可以从私有仓库拉取：

```bash
# 拉取镜像测试
docker pull 192.168.11.202:15200/openmanus:latest

# 查看镜像
docker images | grep openmanus
```

## ⏱️ 时间预估

| 步骤 | 预计时间 | 说明 |
|------|----------|------|
| 配置 Docker | < 1 分钟 | 创建和应用配置文件 |
| 重启 Docker | ~5 秒 | systemctl restart |
| 重启容器 | ~10 秒 | docker-compose up |
| 推送镜像 | 5-10 分钟 | 取决于网络速度（镜像 10.6GB） |
| **总计** | **6-12 分钟** | |

## 🔧 常见问题

### 问题 1: `http: server gave HTTP response to HTTPS client`

**原因**: Docker 默认使用 HTTPS，私有仓库使用 HTTP

**解决**: 执行步骤 1-3，配置 `insecure-registries`

**验证配置**:
```bash
cat /etc/docker/daemon.json
```

应该包含：
```json
{
  "insecure-registries": ["192.168.11.202:15200"]
}
```

### 问题 2: 无法连接到私有仓库

**检查步骤**:

```bash
# 1. 检查网络连通性
ping -c 3 192.168.11.202

# 2. 检查端口是否开放
curl -I http://192.168.11.202:15200

# 3. 检查防火墙规则
sudo firewall-cmd --list-ports  # CentOS/RHEL
sudo ufw status                 # Ubuntu/Debian
```

**预期结果**:
- ping 应该能通
- curl 应该返回 HTTP 200

### 问题 3: 推送速度慢

**原因**: 镜像较大（10.6GB），网络带宽限制

**正常速度**: 约 400-500MB/30秒

**优化建议**:
1. 使用有线网络而非 WiFi
2. 确保没有其他大流量应用
3. 考虑在网络空闲时段推送

### 问题 4: 权限被拒绝

**错误示例**:
```
Got permission denied while trying to connect to the Docker daemon socket
```

**解决**:
```bash
# 方式 1: 使用 sudo
sudo docker push 192.168.11.202:15200/openmanus:latest

# 方式 2: 将用户添加到 docker 组
sudo usermod -aG docker $USER
# 注销后重新登录生效
```

## 📊 镜像信息

| 属性 | 值 |
|------|-----|
| 镜像名称 | openmanus |
| 镜像大小 | ~10.6 GB |
| 包含内容 | Python 3.12, Playwright, Chromium, 所有依赖 |
| 基础镜像 | python:3.12-slim |
| 架构 | amd64 |

## 🌐 仓库信息

| 属性 | 值 |
|------|-----|
| 仓库地址 | 192.168.11.202 |
| 端口 | 15200 |
| 协议 | HTTP (不安全) |
| 类型 | Docker Registry v2 |

## 📂 相关文件

| 文件 | 路径 | 说明 |
|------|------|------|
| 推送脚本 | `./push_to_registry.sh` | 自动化推送脚本 |
| 本文档 | `./PUSH_TO_REGISTRY.md` | 详细说明文档 |
| Docker 配置 | `/etc/docker/daemon.json` | Docker daemon 配置 |
| 临时配置 | `/tmp/daemon.json` | 临时生成的配置文件 |
| Compose 配置 | `./docker-compose.yml` | 容器编排配置 |

## 🔐 安全注意事项

1. **不安全的仓库**: 私有仓库使用 HTTP，传输未加密
2. **内网使用**: 建议仅在内网环境使用
3. **生产环境**: 生产环境应使用 HTTPS + 认证
4. **配置备份**: 修改前已自动备份原配置到 `.bak` 文件

## 📚 参考资料

- [Docker Registry Documentation](https://docs.docker.com/registry/)
- [Docker Daemon Configuration](https://docs.docker.com/engine/reference/commandline/dockerd/)
- [Insecure Registries](https://docs.docker.com/registry/insecure/)

## 🆘 获取帮助

如遇问题，请检查：

1. **Docker 日志**:
   ```bash
   sudo journalctl -u docker -n 50
   ```

2. **容器日志**:
   ```bash
   docker-compose logs --tail=50
   ```

3. **网络连接**:
   ```bash
   telnet 192.168.11.202 15200
   ```

4. **Docker 配置**:
   ```bash
   docker info | grep -A 5 "Insecure Registries"
   ```
