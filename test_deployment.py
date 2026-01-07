#!/usr/bin/env python
"""
OpenManus 部署验证测试脚本
测试：基本功能 + 浏览器自动化
"""

import asyncio
import sys
from pathlib import Path

# 添加项目路径
sys.path.insert(0, "/app/OpenManus")


def test_basic_config():
    """测试 1: 验证配置加载"""
    print("=" * 60)
    print("测试 1: 验证配置加载")
    print("=" * 60)

    try:
        from app.config import Config

        config = Config()

        print(f"✅ 配置加载成功")
        print(f"   模型: {config.llm.model}")
        print(f"   API地址: {config.llm.base_url}")
        print(f"   温度: {config.llm.temperature}")
        print(f"   最大Tokens: {config.llm.max_tokens}")
        return True
    except Exception as e:
        print(f"❌ 配置加载失败: {e}")
        return False


def test_llm_connection():
    """测试 2: 验证 LLM 连接"""
    print("\n" + "=" * 60)
    print("测试 2: 验证 LLM 连接和响应")
    print("=" * 60)

    try:
        from app.config import Config
        from app.llm import LLM

        config = Config()
        llm = LLM(config.llm)

        # 简单的测试请求
        messages = [{"role": "user", "content": "请用一句话介绍你自己"}]

        print("发送测试请求...")
        response = llm.create_completion(messages)

        print(f"✅ LLM 响应成功")
        print(f"   响应内容: {response[:100]}...")
        return True
    except Exception as e:
        print(f"❌ LLM 连接失败: {e}")
        import traceback

        traceback.print_exc()
        return False


def test_playwright_installation():
    """测试 3: 验证 Playwright 浏览器安装"""
    print("\n" + "=" * 60)
    print("测试 3: 验证 Playwright 浏览器安装")
    print("=" * 60)

    try:
        from playwright.sync_api import sync_playwright

        with sync_playwright() as p:
            # 检查浏览器是否已安装
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()

            # 访问测试页面
            page.goto("https://www.baidu.com")
            title = page.title()

            browser.close()

            print(f"✅ Playwright 浏览器可用")
            print(f"   测试页面标题: {title}")
            return True
    except Exception as e:
        print(f"❌ Playwright 浏览器测试失败: {e}")
        import traceback

        traceback.print_exc()
        return False


def test_boss_login_simulation():
    """测试 4: 模拟 Boss 招聘登录流程"""
    print("\n" + "=" * 60)
    print("测试 4: Boss 招聘网站访问测试")
    print("=" * 60)

    try:
        from playwright.sync_api import sync_playwright

        with sync_playwright() as p:
            print("启动浏览器...")
            browser = p.chromium.launch(
                headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"]
            )

            context = browser.new_context(
                viewport={"width": 1920, "height": 1080},
                user_agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
            )

            page = context.new_page()

            print("访问 Boss 直聘首页...")
            page.goto("https://www.zhipin.com", timeout=30000)

            # 等待页面加载
            page.wait_for_load_state("networkidle", timeout=10000)

            title = page.title()
            url = page.url

            print(f"✅ Boss 直聘网站访问成功")
            print(f"   页面标题: {title}")
            print(f"   当前URL: {url}")

            # 检查关键元素
            try:
                # 检查是否有登录按钮
                login_selectors = ["text=登录", ".btn-sign-in", '[ka="header-login"]']

                login_found = False
                for selector in login_selectors:
                    try:
                        if page.locator(selector).first.is_visible(timeout=2000):
                            print(f"   ✓ 找到登录按钮: {selector}")
                            login_found = True
                            break
                    except:
                        continue

                if login_found:
                    print(f"   ✓ 页面加载正常，可进行登录操作")
                else:
                    print(f"   ⚠ 未找到登录按钮，但页面访问成功")

            except Exception as e:
                print(f"   ⚠ 元素检测异常: {e}")

            browser.close()
            return True

    except Exception as e:
        print(f"❌ Boss 直聘测试失败: {e}")
        import traceback

        traceback.print_exc()
        return False


def main():
    """主测试函数"""
    print("\n" + "🚀" * 30)
    print("OpenManus Docker 部署完整性验证")
    print("🚀" * 30 + "\n")

    results = []

    # 执行所有测试
    results.append(("配置加载", test_basic_config()))
    results.append(("LLM连接", test_llm_connection()))
    results.append(("Playwright安装", test_playwright_installation()))
    results.append(("Boss直聘访问", test_boss_login_simulation()))

    # 汇总结果
    print("\n" + "=" * 60)
    print("测试结果汇总")
    print("=" * 60)

    all_passed = True
    for name, passed in results:
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{status} - {name}")
        if not passed:
            all_passed = False

    print("\n" + "=" * 60)
    if all_passed:
        print("🎉 所有测试通过！部署验证成功！")
        print("=" * 60)
        return 0
    else:
        print("⚠️  部分测试失败，请检查上述错误信息")
        print("=" * 60)
        return 1


if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)
