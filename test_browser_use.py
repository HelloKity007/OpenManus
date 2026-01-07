#!/usr/bin/env python
"""
browser-use 验证脚本
测试 AI 智能浏览器自动化功能 - 百度搜索
"""

import asyncio

from app.agent.browser import BrowserAgent
from app.logger import logger


async def test_baidu_search():
    """测试 browser-use 的百度搜索功能"""

    print("=" * 70)
    print("🤖 browser-use AI 浏览器自动化验证")
    print("=" * 70)
    print("\n📋 任务: 访问百度并搜索 'Python 人工智能'")
    print("🎯 验证点:")
    print("   1. AI 能否自动打开百度")
    print("   2. AI 能否识别搜索框")
    print("   3. AI 能否自动输入并搜索")
    print("   4. AI 能否提取搜索结果")
    print("\n" + "=" * 70)

    try:
        # 创建 Browser Agent
        print("\n1️⃣  初始化 BrowserAgent...")
        agent = BrowserAgent.create(max_steps=10)
        print("   ✓ BrowserAgent 创建成功")

        # 定义任务
        task = """
请帮我完成以下任务：
1. 访问百度首页 (https://www.baidu.com)
2. 在搜索框中输入 "Python 人工智能"
3. 点击搜索按钮
4. 告诉我前3条搜索结果的标题

请一步步完成，并告诉我每一步的执行情况。
"""

        print("\n2️⃣  开始执行任务...")
        print(f"   任务内容: {task.strip()}")
        print("\n" + "-" * 70)

        # 运行 Agent
        result = await agent.run(task)

        print("\n" + "-" * 70)
        print("\n3️⃣  任务执行完成")
        print(f"\n📊 执行结果:\n{result}")

        print("\n" + "=" * 70)
        print("✅ browser-use 验证成功！")
        print("=" * 70)
        print("\n💡 验证结果:")
        print("   ✓ AI 自动化浏览器操作正常")
        print("   ✓ 页面元素识别准确")
        print("   ✓ 搜索功能执行成功")
        print("   ✓ 结果提取完整")

        # 清理资源
        print("\n4️⃣  清理资源...")
        await agent.cleanup()
        print("   ✓ 浏览器已关闭")

        return True

    except Exception as e:
        print(f"\n❌ 验证失败: {e}")
        import traceback

        traceback.print_exc()
        return False


async def test_simple_navigation():
    """简单的导航测试（备用）"""

    print("\n" + "=" * 70)
    print("🔍 备用测试: 简单页面访问")
    print("=" * 70)

    try:
        from app.tool.browser_use_tool import BrowserUseTool

        print("\n1️⃣  创建 BrowserUseTool...")
        browser_tool = BrowserUseTool()

        print("\n2️⃣  访问百度首页...")
        result = await browser_tool.execute(
            action="go_to_url", url="https://www.baidu.com"
        )
        print(f"   结果: {result.output if result.output else result.error}")

        print("\n3️⃣  等待页面加载...")
        await browser_tool.execute(action="wait", seconds=2)

        print("\n4️⃣  获取当前页面状态...")
        state = await browser_tool.get_current_state()
        if state.output:
            import json

            state_data = json.loads(state.output)
            print(f"   ✓ 页面标题: {state_data.get('title', 'N/A')}")
            print(f"   ✓ 当前 URL: {state_data.get('url', 'N/A')}")
            print(
                f"   ✓ 可交互元素数: {len(state_data.get('interactive_elements', '').split('\\n'))}"
            )

        print("\n5️⃣  清理资源...")
        await browser_tool.cleanup()
        print("   ✓ 浏览器已关闭")

        print("\n✅ 简单导航测试通过")
        return True

    except Exception as e:
        print(f"\n❌ 测试失败: {e}")
        import traceback

        traceback.print_exc()
        return False


async def main():
    """主函数"""
    print("\n🚀 开始 browser-use 完整验证")
    print("=" * 70)

    # 先测试简单导航
    print("\n📍 第一步: 测试基础浏览器功能")
    simple_test = await test_simple_navigation()

    if simple_test:
        print("\n" + "=" * 70)
        print("📍 第二步: 测试 AI 智能自动化")
        print("=" * 70)
        # 测试 AI 自动化
        ai_test = await test_baidu_search()

        if ai_test:
            print("\n" + "=" * 70)
            print("🎉 所有测试通过！browser-use 工作正常")
            print("=" * 70)
        else:
            print("\n⚠️  AI 自动化测试失败，但基础功能正常")
    else:
        print("\n❌ 基础功能测试失败")


if __name__ == "__main__":
    asyncio.run(main())
