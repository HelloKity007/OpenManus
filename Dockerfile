# 使用华为云镜像的 Python 3.12 镜像作为基础镜像
FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/python:3.12-slim

WORKDIR /app/OpenManus

# 配置中国镜像源（Debian bookworm）
RUN rm -rf /etc/apt/sources.list.d/* && \
    echo "deb https://mirrors.ustc.edu.cn/debian/ bookworm main contrib non-free non-free-firmware" > /etc/apt/sources.list && \
    echo "deb https://mirrors.ustc.edu.cn/debian/ bookworm-updates main contrib non-free non-free-firmware" >> /etc/apt/sources.list && \
    echo "deb https://mirrors.ustc.edu.cn/debian/ bookworm-backports main contrib non-free non-free-firmware" >> /etc/apt/sources.list && \
    echo "deb https://mirrors.ustc.edu.cn/debian-security/ bookworm-security main contrib non-free non-free-firmware" >> /etc/apt/sources.list

# 安装系统依赖和中文字体
RUN apt-get update && apt-get install -y --no-install-recommends \
    git \
    curl \
    wget \
    # Playwright 所需的浏览器依赖
    libglib2.0-0 \
    libnss3 \
    libnspr4 \
    libdbus-1-3 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdrm2 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libasound2 \
    libpango-1.0-0 \
    libcairo2 \
    # 中文字体支持（修复截图中文显示问题）
    fonts-noto-cjk \
    fonts-wqy-zenhei \
    fonts-wqy-microhei \
    fontconfig \
    # VNC 和虚拟显示支持（实时监控）
    x11vnc \
    xvfb \
    fluxbox \
    novnc \
    websockify \
    && fc-cache -fv \
    && rm -rf /var/lib/apt/lists/*

# 配置 pip 使用清华镜像源
RUN pip config set global.index-url https://pypi.tuna.tsinghua.edu.cn/simple

# 安装 uv 包管理器
RUN pip install --no-cache-dir uv

# 复制依赖文件并安装（使用清华镜像源）
COPY requirements.txt .
RUN uv pip install --system --prerelease=allow -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple

# 安装 Playwright 浏览器（可选，如需要浏览器自动化）
RUN playwright install chromium

# 复制项目文件
COPY . .

# 创建必要的目录
RUN mkdir -p /app/OpenManus/workspace /app/OpenManus/logs

# 复制启动脚本
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# 设置环境变量
ENV PYTHONUNBUFFERED=1
ENV PYTHONPATH=/app/OpenManus

# 暴露端口（用于 MCP 服务器等）
EXPOSE 8000

# 使用启动脚本
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["bash"]
