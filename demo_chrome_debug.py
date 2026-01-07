#!/usr/bin/env python
"""
Chrome 远程调试监控演示
通过 HTTP 端口直接访问浏览器
"""

import asyncio
import time


async def test_chrome_remote_debug():
    """演示 Chrome 远程调试实时监控"""

    print("=" * 70)
    print("🌐 Chrome 远程调试监控演示")
    print("=" * 70)
    print()
    print("📺 有两种方式查看浏览器操作：")
    print()
    print("方式1：Chrome DevTools（推荐！）")
    print("   1. 在本地 Chrome 浏览器中打开: chrome://inspect")
    print("   2. 点击 'Configure' 配置")
    print("   3. 添加: localhost:15043")
    print("   4. 等待几秒，会看到远程浏览器")
    print("   5. 点击 'inspect' 即可实时查看！")
    print()
    print("方式2：直接访问调试端点")
    print("   在浏览器中打开: http://localhost:15043")
    print("   可以看到所有可调试的页面列表")
    print()
    print("=" * 70)
    print()
    print("⏳ 等待 10 秒，让你配置 Chrome DevTools...")

    for i in range(10, 0, -1):
        print(f"   {i} 秒...", end="\r", flush=True)
        time.sleep(1)

    print("\n\n✅ 开始浏览器自动化，你现在应该能在 DevTools 中看到！\n")

    try:
        from app.tool.browser_use_tool import BrowserUseTool

        # 创建浏览器工具
        print("1️⃣  启动浏览器（在 DevTools 中观察）...")
        browser = BrowserUseTool()
        await asyncio.sleep(2)

        # 访问百度
        print("\n2️⃣  访问百度首页...")
        await browser.execute(action="go_to_url", url="https://www.baidu.com")
        print("   ✓ 已访问百度（观察 DevTools）")
        await asyncio.sleep(5)

        # 访问 GitHub
        print("\n3️⃣  访问 GitHub...")
        await browser.execute(action="go_to_url", url="https://github.com")
        print("   ✓ 已访问 GitHub（观察 DevTools）")
        await asyncio.sleep(5)

        # 访问知乎
        print("\n4️⃣  访问知乎...")
        await browser.execute(action="go_to_url", url="https://www.zhihu.com")
        print("   ✓ 已访问知乎（观察 DevTools）")
        await asyncio.sleep(5)

        # 清理
        print("\n5️⃣  保持浏览器打开 30 秒，供你观察...")
        print("   （你可以在 DevTools 中查看控制台、网络请求、DOM 结构等）")
        await asyncio.sleep(30)

        print("\n6️⃣  关闭浏览器...")
        await browser.cleanup()
        print("   ✓ 浏览器已关闭")

        print("\n" + "=" * 70)
        print("✅ Chrome 远程调试监控演示完成！")
        print("=" * 70)
        print("\n💡 说明:")
        print("   - 你应该在 Chrome DevTools 中看到了所有操作")
        print("   - 可以查看控制台日志、网络请求、DOM 结构")
        print("   - 可以实时调试和修改页面")
        print("   - 比 VNC 更强大，更方便！")
        print("\n" + "=" * 70)

        return True

    except Exception as e:
        print(f"\n❌ 演示失败: {e}")
        import traceback

        traceback.print_exc()
        return False


if __name__ == "__main__":
    print("\n🚀 启动 Chrome 远程调试监控演示")
    print("=" * 70)
    print("\n📋 配置步骤:")
    print("   1. 在本地 Chrome 打开: chrome://inspect")
    print("   2. 点击 'Configure'")
    print("   3. 添加: localhost:15043")
    print("   4. 点击 'Done'")
    print("   5. 等待远程目标出现")
    print("   6. 点击 'inspect' 开始监控")
    print("\n" + "=" * 70)
    print()

    asyncio.run(test_chrome_remote_debug())
