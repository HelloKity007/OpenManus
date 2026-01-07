#!/usr/bin/env python
"""
VNC 监控演示脚本
测试实时查看浏览器操作
"""

import asyncio
import time


async def test_vnc_monitoring():
    """演示 VNC 实时监控浏览器操作"""

    print("=" * 70)
    print("🖥️  VNC 实时监控演示")
    print("=" * 70)
    print("\n📺 请在浏览器中打开: http://localhost:6080/vnc.html")
    print("   密码: openmanus123")
    print("\n⏳ 等待 10 秒，让你准备好...")

    for i in range(10, 0, -1):
        print(f"   {i} 秒...", end="\r", flush=True)
        time.sleep(1)

    print("\n\n✅ 开始浏览器自动化，你现在应该能在 VNC 中看到浏览器窗口！\n")

    try:
        from app.tool.browser_use_tool import BrowserUseTool

        # 创建浏览器工具
        print("1️⃣  启动浏览器（你现在应该能在 VNC 中看到浏览器窗口）...")
        browser = BrowserUseTool()

        # 访问百度
        print("\n2️⃣  访问百度首页...")
        await browser.execute(action="go_to_url", url="https://www.baidu.com")
        print("   ✓ 已访问百度（观察 VNC 窗口）")

        # 等待观察
        print("\n3️⃣  等待 5 秒，观察页面...")
        await asyncio.sleep(5)

        # 访问百度搜索
        print("\n4️⃣  执行搜索...")
        await browser.execute(
            action="go_to_url", url="https://www.baidu.com/s?wd=OpenManus AI Agent"
        )
        print("   ✓ 已执行搜索（观察 VNC 窗口）")

        # 等待观察
        print("\n5️⃣  等待 10 秒，观察搜索结果...")
        await asyncio.sleep(10)

        # 访问其他页面
        print("\n6️⃣  访问 GitHub...")
        await browser.execute(action="go_to_url", url="https://github.com")
        print("   ✓ 已访问 GitHub（观察 VNC 窗口）")

        # 等待观察
        print("\n7️⃣  等待 5 秒...")
        await asyncio.sleep(5)

        # 清理
        print("\n8️⃣  关闭浏览器...")
        await browser.cleanup()
        print("   ✓ 浏览器已关闭")

        print("\n" + "=" * 70)
        print("✅ VNC 监控演示完成！")
        print("=" * 70)
        print("\n💡 说明:")
        print("   - 你应该在 VNC 中看到了所有浏览器操作")
        print("   - 可以实时观察浏览器的每个动作")
        print("   - 就像在本地运行浏览器一样！")
        print("\n" + "=" * 70)

        return True

    except Exception as e:
        print(f"\n❌ 演示失败: {e}")
        import traceback

        traceback.print_exc()
        return False


if __name__ == "__main__":
    print("\n🚀 启动 VNC 监控演示")
    print("=" * 70)
    print("\n📋 注意事项:")
    print("   1. 确保 VNC 服务已启动")
    print("   2. 在浏览器中打开 http://localhost:6080/vnc.html")
    print("   3. 输入密码: openmanus123")
    print("   4. 你将看到实时的浏览器操作！")
    print("\n" + "=" * 70)
    print()

    asyncio.run(test_vnc_monitoring())
