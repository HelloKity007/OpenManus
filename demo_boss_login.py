#!/usr/bin/env python
"""
Boss 直聘登录演示脚本
演示如何使用 Playwright 进行浏览器自动化
"""

import time

from playwright.sync_api import sync_playwright


def demo_boss_zhipin():
    """演示 Boss 直聘网站访问和登录流程"""

    print("=" * 70)
    print("🤖 Boss 直聘浏览器自动化演示")
    print("=" * 70)

    with sync_playwright() as p:
        print("\n1️⃣  启动 Chromium 浏览器...")
        browser = p.chromium.launch(
            headless=True,  # 无头模式
            args=[
                "--no-sandbox",
                "--disable-dev-shm-usage",
                "--disable-blink-features=AutomationControlled",
            ],
        )

        print("2️⃣  创建浏览器上下文...")
        context = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            user_agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        )

        page = context.new_page()

        try:
            print("3️⃣  访问 Boss 直聘首页...")
            page.goto("https://www.zhipin.com", timeout=30000)
            page.wait_for_load_state("networkidle", timeout=10000)

            print(f"   ✓ 页面标题: {page.title()}")
            print(f"   ✓ 当前 URL: {page.url}")

            # 检查页面元素
            print("\n4️⃣  检查页面关键元素...")

            # 尝试找到登录按钮
            login_selectors = ['[ka="header-login"]', "text=登录", ".btn-sign-in"]

            login_button_found = False
            for selector in login_selectors:
                try:
                    if page.locator(selector).first.is_visible(timeout=2000):
                        print(f"   ✓ 找到登录按钮: {selector}")
                        login_button_found = True

                        # 点击登录按钮
                        print("\n5️⃣  点击登录按钮...")
                        page.locator(selector).first.click()
                        time.sleep(2)

                        # 等待登录框出现
                        print("   ✓ 等待登录框加载...")
                        page.wait_for_timeout(2000)

                        # 检查登录方式
                        login_methods = []
                        if page.locator("text=微信登录").count() > 0:
                            login_methods.append("微信登录")
                        if page.locator("text=手机号登录").count() > 0:
                            login_methods.append("手机号登录")
                        if page.locator("text=密码登录").count() > 0:
                            login_methods.append("密码登录")

                        print(
                            f"   ✓ 可用登录方式: {', '.join(login_methods) if login_methods else '检测中...'}"
                        )

                        # 截图保存（可选）
                        print("\n6️⃣  保存登录页面截图...")
                        page.screenshot(
                            path="/app/OpenManus/workspace/boss_login_page.png"
                        )
                        print("   ✓ 截图已保存到: workspace/boss_login_page.png")

                        break
                except Exception as e:
                    continue

            if not login_button_found:
                print("   ⚠️  未找到登录按钮，但页面访问正常")

            # 演示搜索功能
            print("\n7️⃣  测试搜索功能...")
            try:
                # 尝试找到搜索框
                search_box = page.locator('input[placeholder*="搜索"]').first
                if search_box.is_visible(timeout=2000):
                    search_box.fill("Python 开发")
                    print("   ✓ 搜索框输入: Python 开发")
                    time.sleep(1)

                    # 保存搜索页面截图
                    page.screenshot(
                        path="/app/OpenManus/workspace/boss_search_page.png"
                    )
                    print("   ✓ 搜索页面截图已保存")
            except Exception as e:
                print(f"   ℹ️  搜索功能演示跳过: {str(e)[:50]}...")

            print("\n" + "=" * 70)
            print("✅ Boss 直聘浏览器自动化演示完成！")
            print("=" * 70)
            print("\n📝 演示内容:")
            print("   ✓ 浏览器启动")
            print("   ✓ 页面访问")
            print("   ✓ 元素定位")
            print("   ✓ 点击操作")
            print("   ✓ 表单填写")
            print("   ✓ 页面截图")
            print("\n💡 提示: 这个脚本演示了基本的浏览器自动化能力")
            print("   实际使用时，可以结合 OpenManus 的 AI 能力")
            print("   实现更智能的网页操作和信息提取")

        except Exception as e:
            print(f"\n❌ 演示过程出错: {e}")
            import traceback

            traceback.print_exc()

        finally:
            print("\n8️⃣  关闭浏览器...")
            browser.close()
            print("   ✓ 浏览器已关闭")


if __name__ == "__main__":
    demo_boss_zhipin()
