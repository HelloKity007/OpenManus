#!/usr/bin/env python
"""
保持浏览器运行，用于 Chrome 远程调试
"""

import asyncio
import time


async def keep_browser_running():
    """保持浏览器运行，供远程调试使用"""

    print("=" * 70)
    print("🌐 启动浏览器用于 Chrome 远程调试")
    print("=" * 70)
    print()
    print("📺 现在可以通过以下方式访问：")
    print()
    print("方式1：Chrome DevTools（推荐）")
    print("   1. 在本地 Chrome 打开: chrome://inspect")
    print("   2. 点击 'Configure' 添加: localhost:15043")
    print("   3. 点击 'Done' 保存")
    print("   4. 等待 'Remote Target' 出现")
    print("   5. 点击 'inspect' 开始调试")
    print()
    print("方式2：直接访问端点")
    print("   http://localhost:15043")
    print()
    print("=" * 70)
    print()

    try:
        from app.tool.browser_use_tool import BrowserUseTool

        print("🚀 正在启动浏览器...")
        browser = BrowserUseTool()

        print("✅ 浏览器已启动！")
        print()
        print("📍 访问百度首页作为示例...")
        await browser.execute(action="go_to_url", url="https://www.baidu.com")
        print("   ✓ 已访问百度")
        print()
        print("=" * 70)
        print("⏰ 浏览器将保持运行，按 Ctrl+C 停止")
        print("=" * 70)
        print()
        print("💡 提示：")
        print("   - 浏览器现在处于打开状态")
        print("   - 你可以在 Chrome DevTools 中查看和调试")
        print("   - 可以在 DevTools 中输入 URL 导航到其他页面")
        print("   - 程序会一直运行直到你手动停止")
        print()

        # 保持浏览器运行
        while True:
            await asyncio.sleep(60)
            print(f"[{time.strftime('%H:%M:%S')}] 浏览器运行中...")

    except KeyboardInterrupt:
        print("\n\n⏹️  收到停止信号，关闭浏览器...")
        await browser.cleanup()
        print("✅ 浏览器已关闭")
    except Exception as e:
        print(f"\n❌ 错误: {e}")
        import traceback

        traceback.print_exc()
        return False


if __name__ == "__main__":
    print("\n🎯 启动 Chrome 远程调试服务")
    print("=" * 70)
    print()

    try:
        asyncio.run(keep_browser_running())
    except KeyboardInterrupt:
        print("\n✅ 已停止")
