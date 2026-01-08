"""
Browser Connector Module
浏览器连接器模块 - 提供本地浏览器连接功能
"""

from app.browser_connector.local_browser_tool import LocalBrowserConnectorTool
from app.browser_connector.websocket_server import (
    BrowserConnectorServer,
    browser_connector_server,
)

__all__ = [
    "LocalBrowserConnectorTool",
    "BrowserConnectorServer",
    "browser_connector_server",
]
