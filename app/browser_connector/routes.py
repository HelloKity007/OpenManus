"""
Browser Connector API Routes
浏览器连接器 API 路由
"""

from fastapi import APIRouter, WebSocket
from app.browser_connector import browser_connector_server

router = APIRouter(prefix="/browser_connector", tags=["Browser Connector"])


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for browser extension connection
    """
    await browser_connector_server.handle_connection(websocket)


@router.get("/status")
async def get_status():
    """
    Get browser connector status
    """
    return {
        "active_connections": len(browser_connector_server.connections),
        "extensions": list(browser_connector_server.extension_to_session.keys()),
    }


@router.get("/connections")
async def list_connections():
    """
    List all active browser connections
    """
    connections = []
    for session_id, conn in browser_connector_server.connections.items():
        connections.append({
            "session_id": session_id,
            "extension_id": conn.extension_id,
            "browser_info": conn.browser_info,
            "connected_at": conn.connected_at,
            "active_tasks": list(conn.active_tasks),
        })
    
    return {
        "total": len(connections),
        "connections": connections,
    }
