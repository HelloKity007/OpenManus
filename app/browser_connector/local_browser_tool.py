"""
Local Browser Connector Tool
本地浏览器连接器工具 - 与浏览器扩展通信，执行浏览器操作
"""

import asyncio
import logging
from typing import Any, Dict, Optional

from pydantic import Field

from app.browser_connector.websocket_server import Message, browser_connector_server
from app.tool.base import BaseTool, ToolResult

logger = logging.getLogger(__name__)


class LocalBrowserConnectorTool(BaseTool):
    """本地浏览器连接器工具"""

    name: str = "local_browser_connector"
    description: str = """
    Connect to user's local browser through browser extension and execute automation tasks.
    This tool allows accessing websites where the user is already logged in, utilizing existing sessions.
    
    Best for:
    - Accessing authenticated systems (CRM, premium tools, social media)
    - Tasks requiring user's logged-in sessions
    - Bypassing CAPTCHA and security checks
    - Working with subscription-based services
    
    Capabilities:
    - Navigate to URLs
    - Click elements
    - Input text
    - Extract content
    - Capture screenshots
    - Execute JavaScript
    """

    parameters: dict = {
        "type": "object",
        "properties": {
            "action": {
                "type": "string",
                "enum": [
                    "navigate",
                    "click",
                    "input",
                    "scroll",
                    "wait",
                    "screenshot",
                    "extract",
                    "evaluate",
                ],
                "description": "The browser action to perform",
            },
            "task_id": {
                "type": "string",
                "description": "Task identifier",
            },
            "parameters": {
                "type": "object",
                "description": "Action-specific parameters",
            },
        },
        "required": ["action", "task_id", "parameters"],
    }

    extension_id: Optional[str] = Field(default=None)
    task_id: Optional[str] = Field(default=None)
    sequence_counter: int = Field(default=0)
    response_queue: asyncio.Queue = Field(default_factory=asyncio.Queue)

    async def execute(
        self,
        action: str,
        task_id: str,
        parameters: Dict[str, Any],
        **kwargs,
    ) -> ToolResult:
        """
        Execute browser action through local browser extension

        Args:
            action: Browser action type (navigate, click, input, etc.)
            task_id: Task identifier
            parameters: Action-specific parameters

        Returns:
            ToolResult with action output or error
        """
        self.task_id = task_id

        try:
            # 如果还没有 extension_id，需要先请求授权
            if not self.extension_id:
                await self._request_authorization(task_id, parameters)

            # 发送操作指令
            self.sequence_counter += 1
            success = await browser_connector_server.send_action_command(
                extension_id=self.extension_id,
                task_id=task_id,
                sequence_id=self.sequence_counter,
                action=action,
                parameters=parameters,
            )

            if not success:
                return ToolResult(
                    error="Failed to send command to browser extension. Is the browser connected?"
                )

            # 等待操作结果
            result = await self._wait_for_result(timeout=30)

            if result.get("status") == "success":
                return ToolResult(output=result.get("output"))
            else:
                return ToolResult(error=result.get("error", "Action failed"))

        except asyncio.TimeoutError:
            return ToolResult(error="Action timeout - no response from browser")
        except Exception as e:
            logger.error(f"Local browser action failed: {e}")
            return ToolResult(error=f"Action failed: {str(e)}")

    async def _request_authorization(self, task_id: str, parameters: Dict[str, Any]):
        """请求用户授权任务"""
        # TODO: 从配置或上下文获取 extension_id
        # 这里需要与 Agent 或任务管理器集成
        
        # 示例：假设有配置的默认扩展
        self.extension_id = "default_extension"

        # 提取需要访问的网站
        required_sites = self._extract_required_sites(parameters)

        # 请求授权
        success = await browser_connector_server.request_authorization(
            extension_id=self.extension_id,
            task_id=task_id,
            description="Execute browser automation task",
            required_sites=required_sites,
            operation_type="read",
            risk_level="medium",
        )

        if not success:
            raise Exception("Failed to request authorization")

        # 等待授权响应
        # TODO: 实现授权响应的等待和处理逻辑

    def _extract_required_sites(self, parameters: Dict[str, Any]) -> list:
        """从参数中提取需要访问的网站"""
        sites = []

        # 如果有 URL 参数
        url = parameters.get("url")
        if url:
            # 提取域名
            try:
                from urllib.parse import urlparse

                parsed = urlparse(url)
                if parsed.netloc:
                    sites.append(parsed.netloc)
            except:
                pass

        return sites if sites else ["unknown"]

    async def _wait_for_result(self, timeout: int = 30) -> Dict[str, Any]:
        """等待操作结果"""
        try:
            result = await asyncio.wait_for(
                self.response_queue.get(), timeout=timeout
            )
            return result
        except asyncio.TimeoutError:
            raise

    async def handle_action_result(self, result_payload: Dict[str, Any]):
        """处理操作结果（由消息路由器调用）"""
        await self.response_queue.put(result_payload)

    async def get_browser_state(self, include_screenshot: bool = True, include_dom: bool = False) -> ToolResult:
        """获取浏览器当前状态"""
        if not self.extension_id or not self.task_id:
            return ToolResult(error="Browser not connected")

        try:
            success = await browser_connector_server.request_state(
                extension_id=self.extension_id,
                task_id=self.task_id,
                include_screenshot=include_screenshot,
                include_dom=include_dom,
            )

            if not success:
                return ToolResult(error="Failed to request browser state")

            # 等待状态更新
            # TODO: 实现状态更新的等待和处理逻辑
            
            return ToolResult(output={"status": "requested"})

        except Exception as e:
            logger.error(f"Failed to get browser state: {e}")
            return ToolResult(error=str(e))

    async def cleanup(self):
        """清理资源"""
        # 清空响应队列
        while not self.response_queue.empty():
            try:
                self.response_queue.get_nowait()
            except:
                break
