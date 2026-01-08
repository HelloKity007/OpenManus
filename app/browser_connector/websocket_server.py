"""
WebSocket Server for Browser Connector
处理浏览器扩展的 WebSocket 连接和消息路由
"""

import asyncio
import json
import logging
import time
from typing import Dict, Optional, Set
from uuid import uuid4

from fastapi import WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)


class Message(BaseModel):
    """WebSocket 消息模型"""

    type: str
    payload: dict
    message_id: str
    timestamp: int = Field(default_factory=lambda: int(time.time() * 1000))


class BrowserConnection:
    """浏览器扩展连接"""

    def __init__(self, websocket: WebSocket, extension_id: str):
        self.websocket = websocket
        self.extension_id = extension_id
        self.session_id = str(uuid4())
        self.connected_at = time.time()
        self.last_heartbeat = time.time()
        self.authenticated = False
        self.browser_info = {}
        self.active_tasks: Set[str] = set()

    async def send_message(self, message: Message):
        """发送消息到浏览器扩展"""
        try:
            await self.websocket.send_text(message.model_dump_json())
            logger.debug(f"Sent message {message.type} to {self.extension_id}")
        except Exception as e:
            logger.error(f"Failed to send message to {self.extension_id}: {e}")
            raise

    async def receive_message(self) -> Optional[Message]:
        """接收来自浏览器扩展的消息"""
        try:
            data = await self.websocket.receive_text()
            message_dict = json.loads(data)
            message = Message(**message_dict)
            logger.debug(f"Received message {message.type} from {self.extension_id}")
            return message
        except WebSocketDisconnect:
            logger.info(f"Browser {self.extension_id} disconnected")
            return None
        except Exception as e:
            logger.error(f"Error receiving message from {self.extension_id}: {e}")
            return None

    def update_heartbeat(self):
        """更新心跳时间"""
        self.last_heartbeat = time.time()

    def is_alive(self, timeout: int = 60) -> bool:
        """检查连接是否存活"""
        return time.time() - self.last_heartbeat < timeout


class BrowserConnectorServer:
    """浏览器连接器服务器"""

    def __init__(self):
        self.connections: Dict[str, BrowserConnection] = {}
        self.extension_to_session: Dict[str, str] = {}
        self.heartbeat_task: Optional[asyncio.Task] = None

    async def handle_connection(self, websocket: WebSocket):
        """处理新的 WebSocket 连接"""
        await websocket.accept()
        logger.info("New WebSocket connection established")

        connection = None
        try:
            # 等待初始化消息
            init_data = await websocket.receive_text()
            init_message = Message(**json.loads(init_data))

            if init_message.type != "CONNECTION_INIT":
                await self._send_error(
                    websocket, init_message.message_id, "INVALID_MESSAGE", "Expected CONNECTION_INIT"
                )
                await websocket.close()
                return

            # 验证认证令牌
            auth_token = init_message.payload.get("auth_token")
            if not auth_token or not self._validate_token(auth_token):
                await self._send_error(
                    websocket, init_message.message_id, "AUTH_FAILED", "Invalid authentication token"
                )
                await websocket.close()
                return

            # 创建连接
            extension_id = init_message.payload.get("extension_id")
            connection = BrowserConnection(websocket, extension_id)
            connection.authenticated = True
            connection.browser_info = init_message.payload.get("browser_info", {})

            # 注册连接
            self.connections[connection.session_id] = connection
            self.extension_to_session[extension_id] = connection.session_id

            logger.info(
                f"Browser connected: {extension_id}, session: {connection.session_id}"
            )

            # 发送连接确认
            await connection.send_message(
                Message(
                    type="CONNECTION_ACK",
                    payload={
                        "session_id": connection.session_id,
                        "server_version": "1.0.0",
                        "capabilities": ["cdp_control", "state_sync", "authorization"],
                    },
                    message_id=init_message.message_id,
                )
            )

            # 启动心跳检查（如果还没启动）
            if self.heartbeat_task is None or self.heartbeat_task.done():
                self.heartbeat_task = asyncio.create_task(self._heartbeat_checker())

            # 消息处理循环
            await self._message_loop(connection)

        except Exception as e:
            logger.error(f"Error handling connection: {e}")
        finally:
            # 清理连接
            if connection:
                await self._cleanup_connection(connection)

    async def _message_loop(self, connection: BrowserConnection):
        """消息处理循环"""
        try:
            while True:
                message = await connection.receive_message()
                if message is None:
                    break

                # 更新心跳时间
                if message.type == "HEARTBEAT":
                    connection.update_heartbeat()
                    await connection.send_message(
                        Message(
                            type="HEARTBEAT_ACK",
                            payload={},
                            message_id=message.message_id,
                        )
                    )
                    continue

                # 路由消息到相应的处理器
                await self._route_message(connection, message)

        except Exception as e:
            logger.error(f"Error in message loop: {e}")

    async def _route_message(self, connection: BrowserConnection, message: Message):
        """路由消息到相应的处理器"""
        # 这里可以添加消息路由逻辑
        # 例如，将消息转发到 Agent 或其他处理器

        logger.info(
            f"Received {message.type} from {connection.extension_id}: {message.payload}"
        )

        # TODO: 实现消息路由逻辑
        # 根据消息类型，调用相应的处理方法
        # 例如：
        # - AUTH_RESPONSE -> 处理授权响应
        # - ACTION_RESULT -> 处理操作结果
        # - STATE_UPDATE -> 处理状态更新
        # - LOG_EVENT -> 记录日志
        # - TASK_COMPLETE -> 处理任务完成
        # - TASK_ERROR -> 处理任务错误

    async def send_to_browser(
        self, extension_id: str, message: Message
    ) -> bool:
        """发送消息到指定的浏览器扩展"""
        session_id = self.extension_to_session.get(extension_id)
        if not session_id:
            logger.warning(f"Browser {extension_id} not connected")
            return False

        connection = self.connections.get(session_id)
        if not connection:
            logger.warning(f"Session {session_id} not found")
            return False

        try:
            await connection.send_message(message)
            return True
        except Exception as e:
            logger.error(f"Failed to send message to {extension_id}: {e}")
            return False

    async def request_authorization(
        self,
        extension_id: str,
        task_id: str,
        description: str,
        required_sites: list,
        operation_type: str = "read",
        risk_level: str = "medium",
        estimated_duration: int = 300,
    ) -> bool:
        """请求浏览器扩展授权任务"""
        message = Message(
            type="AUTH_REQUEST",
            payload={
                "task_id": task_id,
                "task_description": description,
                "required_sites": required_sites,
                "operation_type": operation_type,
                "risk_level": risk_level,
                "estimated_duration": estimated_duration,
            },
            message_id=f"auth_req_{task_id}",
        )

        return await self.send_to_browser(extension_id, message)

    async def send_action_command(
        self,
        extension_id: str,
        task_id: str,
        sequence_id: int,
        action: str,
        parameters: dict,
        timeout: int = 30000,
    ) -> bool:
        """发送操作指令到浏览器扩展"""
        message = Message(
            type="ACTION_COMMAND",
            payload={
                "task_id": task_id,
                "sequence_id": sequence_id,
                "action": action,
                "parameters": parameters,
                "timeout": timeout,
            },
            message_id=f"action_{task_id}_{sequence_id}",
        )

        return await self.send_to_browser(extension_id, message)

    async def request_state(
        self, extension_id: str, task_id: str, include_screenshot: bool = True, include_dom: bool = True
    ) -> bool:
        """请求浏览器状态"""
        message = Message(
            type="STATE_REQUEST",
            payload={
                "task_id": task_id,
                "include_screenshot": include_screenshot,
                "include_dom": include_dom,
            },
            message_id=f"state_req_{task_id}_{int(time.time())}",
        )

        return await self.send_to_browser(extension_id, message)

    async def _cleanup_connection(self, connection: BrowserConnection):
        """清理连接"""
        try:
            # 从连接池中移除
            if connection.session_id in self.connections:
                del self.connections[connection.session_id]

            if connection.extension_id in self.extension_to_session:
                del self.extension_to_session[connection.extension_id]

            logger.info(f"Cleaned up connection: {connection.extension_id}")
        except Exception as e:
            logger.error(f"Error cleaning up connection: {e}")

    async def _heartbeat_checker(self):
        """定期检查连接心跳"""
        while True:
            try:
                await asyncio.sleep(30)

                # 检查所有连接的心跳
                dead_connections = []
                for session_id, connection in self.connections.items():
                    if not connection.is_alive():
                        logger.warning(
                            f"Connection {connection.extension_id} heartbeat timeout"
                        )
                        dead_connections.append(connection)

                # 清理超时连接
                for connection in dead_connections:
                    try:
                        await connection.websocket.close()
                    except:
                        pass
                    await self._cleanup_connection(connection)

            except Exception as e:
                logger.error(f"Error in heartbeat checker: {e}")

    def _validate_token(self, token: str) -> bool:
        """验证认证令牌"""
        # TODO: 实现实际的令牌验证逻辑
        # 例如，验证 JWT 令牌
        return len(token) > 0

    async def _send_error(
        self, websocket: WebSocket, message_id: str, error_code: str, error_message: str
    ):
        """发送错误消息"""
        try:
            error_msg = Message(
                type="CONNECTION_ERROR",
                payload={
                    "error_code": error_code,
                    "error_message": error_message,
                },
                message_id=message_id,
            )
            await websocket.send_text(error_msg.model_dump_json())
        except Exception as e:
            logger.error(f"Failed to send error message: {e}")


# 全局服务器实例
browser_connector_server = BrowserConnectorServer()
