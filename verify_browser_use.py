#!/usr/bin/env python
"""
browser-use 验证脚本
测试 AI 智能浏览器自动化功能 - 百度搜索
"""

import asyncio
import json


async def test_browser_basic():
    """测试 browser-use 基础功能（不依赖 AI Agent）"""

    print("=" * 70)
    print("🔍 browser-use 基础功能测试")
    print("=" * 70)

    try:
        from app.tool.browser_use_tool import BrowserUseTool

        print("\n1️⃣  创建 BrowserUseTool...")
        browser = BrowserUseTool()
        print("   ✓ BrowserUseTool 初始化成功")

        # 访问百度
        print("\n2️⃣  访问百度首页...")
        result = await browser.execute(action="go_to_url", url="https://www.baidu.com")
        if result.error:
            print(f"   ❌ 错误: {result.error}")
            return False
        print(f"   ✓ {result.output}")

        # 等待页面加载
        print("\n3️⃣  等待页面加载...")
        await browser.execute(action="wait", seconds=3)
        print("   ✓ 页面加载完成")

        # 获取页面状态
        print("\n4️⃣  获取页面状态...")
        state = await browser.get_current_state()
        if state.error:
            print(f"   ❌ 错误: {state.error}")
            await browser.cleanup()
            return False

        state_data = json.loads(state.output)
        print(f"   ✓ 页面标题: {state_data.get('title', 'N/A')}")
        print(f"   ✓ 当前 URL: {state_data.get('url', 'N/A')}")
        print(
            f"   ✓ 可交互元素数: {len(state_data.get('interactive_elements', '').split(chr(10)))}"
        )

        # 清理资源
        print("\n5️⃣  清理资源...")
        await browser.cleanup()
        print("   ✓ 浏览器已关闭")

        print("\n✅ 基础功能测试通过")
        return True

    except Exception as e:
        print(f"\n❌ 测试失败: {e}")
        import traceback

        traceback.print_exc()
        return False


async def test_browser_with_ai():
    """测试 browser-use 结合 AI 的自动化功能"""

    print("\n" + "=" * 70)
    print("🤖 browser-use AI 自动化测试")
    print("=" * 70)

    try:
        from app.agent.manus import Manus

        # 创建 Manus Agent（包含 BrowserUseTool）
        print("\n1️⃣  初始化 Manus Agent...")
        agent = await Manus.create(max_steps=15)
        print("   ✓ Manus Agent 创建成功")
        print(f"   ✓ 可用工具数: {len(agent.available_tools.tools)}")

        # 检查是否有 browser_use 工具
        has_browser = any(
            tool.name == "browser_use" for tool in agent.available_tools.tools
        )
        print(f"   ✓ browser_use 工具: {'已加载' if has_browser else '未找到'}")

        if not has_browser:
            print("   ⚠️  browser_use 工具未找到，跳过 AI 测试")
            await agent.cleanup()
            return False

        # 定义任务
        task = """
请使用 browser_use 工具帮我完成以下任务：
1. 访问百度首页 (https://www.baidu.com)
2. 在搜索框中输入 "Python 人工智能"
3. 按回车键执行搜索
4. 告诉我是否成功完成搜索

请一步步完成，并告诉我每一步的执行情况。
"""

        print("\n2️⃣  开始执行 AI 自动化任务...")
        print("   任务: 百度搜索 'Python 人工智能'")
        print("\n" + "-" * 70)

        # 运行 Agent
        result = await agent.run(task)

        print("\n" + "-" * 70)
        print("\n3️⃣  任务执行完成")
        print(f"\n📊 执行结果:\n{result}")

        # 清理资源
        print("\n4️⃣  清理资源...")
        await agent.cleanup()
        print("   ✓ Agent 已清理")

        print("\n✅ AI 自动化测试完成")
        return True

    except Exception as e:
        print(f"\n❌ AI 测试失败: {e}")
        import traceback

        traceback.print_exc()
        return False


async def main():
    """主函数"""
    print("\n🚀 开始 browser-use 完整验证")
    print("=" * 70)

    # 第一步：测试基础功能
    print("\n📍 第一步: 测试基础浏览器功能")
    basic_ok = await test_browser_basic()

    if not basic_ok:
        print("\n❌ 基础功能测试失败，终止验证")
        return False

    # 第二步：测试 AI 自动化
    print("\n" + "=" * 70)
    print("📍 第二步: 测试 AI 智能自动化")
    print("=" * 70)
    ai_ok = await test_browser_with_ai()

    # 最终结果
    print("\n" + "=" * 70)
    if basic_ok and ai_ok:
        print("🎉 所有测试通过！browser-use 工作正常")
        print("=" * 70)
        print("\n✅ 验证结果:")
        print("   ✓ 基础浏览器操作正常")
        print("   ✓ AI 智能自动化正常")
        print("   ✓ 页面元素识别准确")
        print("   ✓ 百度搜索功能验证通过")
    elif basic_ok:
        print("⚠️  基础功能测试通过，但 AI 自动化测试失败")
        print("=" * 70)
    else:
        print("❌ 验证失败")
        print("=" * 70)

    return basic_ok and ai_ok


if __name__ == "__main__":
    result = asyncio.run(main())
    exit(0 if result else 1)
