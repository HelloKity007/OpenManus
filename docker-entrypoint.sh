#!/bin/bash
set -e

# 输出启动信息
echo "========================================="
echo "OpenManus Docker Container Starting..."
echo "========================================="

# 启动虚拟显示服务器 Xvfb
echo "🖥️  Starting Xvfb virtual display..."
export DISPLAY=:99
Xvfb :99 -screen 0 1920x1080x24 > /tmp/xvfb.log 2>&1 &
XVFB_PID=$!
sleep 2
echo "   ✓ Xvfb started (PID: $XVFB_PID)"

# 启动窗口管理器 Fluxbox
echo "🪟  Starting Fluxbox window manager..."
fluxbox > /tmp/fluxbox.log 2>&1 &
FLUXBOX_PID=$!
sleep 2
echo "   ✓ Fluxbox started (PID: $FLUXBOX_PID)"

# 启动 x11vnc VNC 服务器
echo "📡 Starting x11vnc VNC server..."
mkdir -p ~/.vnc
x11vnc -storepasswd ${VNC_PASSWORD:-openmanus123} ~/.vnc/passwd > /dev/null 2>&1
x11vnc -display :99 -forever -shared -rfbauth ~/.vnc/passwd -rfbport 5900 > /tmp/x11vnc.log 2>&1 &
VNC_PID=$!
sleep 2
echo "   ✓ x11vnc started (PID: $VNC_PID)"

# 启动 noVNC Web 服务
echo "🌐 Starting noVNC web service..."
websockify --web=/usr/share/novnc 6080 localhost:5900 > /tmp/novnc.log 2>&1 &
NOVNC_PID=$!
sleep 2
echo "   ✓ noVNC started (PID: $NOVNC_PID)"

# 启动保持运行的浏览器（用于 Chrome 远程调试）
echo "🌐 Starting browser for remote debugging..."
if [ -f "/app/OpenManus/keep_browser_running.py" ]; then
    python /app/OpenManus/keep_browser_running.py > /tmp/browser.log 2>&1 &
    BROWSER_PID=$!
    sleep 3
    echo "   ✓ Browser started (PID: $BROWSER_PID)"
else
    echo "   ⚠️  keep_browser_running.py not found, skipping browser startup"
fi

echo ""
echo "========================================="
echo "✅ All services started successfully!"
echo "========================================="
echo ""
echo "📺 Access Methods:"
echo ""
echo "1. Chrome Remote Debugging (Recommended):"
echo "   - Open: chrome://inspect"
echo "   - Configure: localhost:15043"
echo "   - Or visit: http://localhost:15043"
echo ""
echo "2. noVNC Web Interface:"
echo "   - URL: http://localhost:15042/vnc.html"
echo "   - Password: ${VNC_PASSWORD:-openmanus123}"
echo ""
echo "3. VNC Client:"
echo "   - Address: localhost:15041"
echo "   - Password: ${VNC_PASSWORD:-openmanus123}"
echo ""
echo "4. API Server:"
echo "   - URL: http://localhost:15040"
echo ""
echo "========================================="
echo ""

# 检查配置文件是否存在
if [ ! -f "/app/OpenManus/config/config.toml" ]; then
    echo "⚠️  Warning: config.toml not found!"
    echo "📝 Please create config/config.toml before running the application."
    echo "💡 You can copy from config/config.example.toml"
    echo ""
    echo "Example:"
    echo "  cp config/config.example.toml config/config.toml"
    echo "  # Then edit config/config.toml with your API keys"
    echo ""
fi

# 显示可用的启动命令
echo ""
echo "📌 Available Commands:"
echo "  python main.py       - Run main OpenManus agent"
echo "  python run_mcp.py    - Run MCP tool version"
echo "  python run_flow.py   - Run multi-agent version"
echo ""
echo "🔧 Configuration file: config/config.toml"
echo "📁 Workspace directory: workspace/"
echo "📋 Logs directory: logs/"
echo ""
echo "========================================="

# 执行传入的命令
exec "$@"
