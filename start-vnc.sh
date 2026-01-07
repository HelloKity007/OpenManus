#!/bin/bash
# VNC 和浏览器监控启动脚本

echo "=================================================="
echo "🖥️  启动 VNC 服务用于实时监控浏览器"
echo "=================================================="

# 设置 VNC 密码
VNC_PASSWORD=${VNC_PASSWORD:-openmanus123}
echo "VNC 密码: ${VNC_PASSWORD}"

# 启动虚拟显示服务器
echo "1️⃣  启动 Xvfb 虚拟显示..."
Xvfb :99 -screen 0 1920x1080x24 &
XVFB_PID=$!
sleep 2

# 设置 DISPLAY 环境变量
export DISPLAY=:99

# 启动窗口管理器
echo "2️⃣  启动 Fluxbox 窗口管理器..."
fluxbox &
sleep 2

# 启动 VNC 服务器
echo "3️⃣  启动 x11vnc 服务..."
mkdir -p ~/.vnc
x11vnc -storepasswd ${VNC_PASSWORD} ~/.vnc/passwd
x11vnc -display :99 -forever -shared -rfbauth ~/.vnc/passwd -rfbport 5900 &
VNC_PID=$!

# 启动 noVNC (Web VNC 客户端)
echo "4️⃣  启动 noVNC Web 服务..."
websockify --web=/usr/share/novnc 6080 localhost:5900 &
NOVNC_PID=$!

sleep 2

echo ""
echo "=================================================="
echo "✅ VNC 服务启动成功！"
echo "=================================================="
echo ""
echo "📺 访问方式："
echo "   1. VNC 客户端:  vnc://localhost:5900"
echo "      密码: ${VNC_PASSWORD}"
echo ""
echo "   2. Web 浏览器:  http://localhost:6080/vnc.html"
echo "      密码: ${VNC_PASSWORD}"
echo ""
echo "=================================================="
echo ""

# 保持脚本运行
wait
