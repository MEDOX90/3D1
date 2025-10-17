import httpx
import os
import asyncio
from typing import Optional, Dict, Any
import logging

logger = logging.getLogger(__name__)

class TripoService:
    def __init__(self):
        self.api_key = os.getenv('TRIPO_API_KEY', '')
        self.base_url = "https://api.tripo3d.ai/v2/openapi"
        # Tighter connect/read timeouts and enable HTTP/2 for better throughput
        self.timeout = httpx.Timeout(30.0, connect=5.0)
        self.client = httpx.AsyncClient(timeout=self.timeout, http2=True)
    
    async def create_text_to_3d_task(self, prompt: str, model_version: str = "v2.0") -> Dict[str, Any]:
        """Create a text-to-3D generation task"""
        if not self.api_key or self.api_key == 'your_tripo_api_key_here':
            # Return mock response for demo
            logger.warning("Tripo API key not configured, using mock response")
            return {
                "code": 0,
                "data": {
                    "task_id": f"mock_task_{asyncio.get_event_loop().time()}"
                }
            }
        
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        data = {
            "type": "text_to_model",
            "prompt": prompt,
            "model_version": model_version
        }
        
        try:
            response = await self.client.post(
                    f"{self.base_url}/task",
                    headers=headers,
                    json=data
                )
                response.raise_for_status()
                return response.json()
        except httpx.HTTPError as e:
            logger.error(f"Tripo API error: {e}")
            raise
    
    async def upload_image(self, file_content: bytes, filename: str, content_type: str) -> Dict[str, Any]:
        """Upload an image to Tripo"""
        if not self.api_key or self.api_key == 'your_tripo_api_key_here':
            # Return mock response for demo
            logger.warning("Tripo API key not configured, using mock response")
            return {
                "code": 0,
                "data": {
                    "image_token": f"mock_token_{asyncio.get_event_loop().time()}"
                }
            }
        
        headers = {
            "Authorization": f"Bearer {self.api_key}"
        }
        
        files = {
            "file": (filename, file_content, content_type)
        }
        
        try:
            response = await self.client.post(
                    f"{self.base_url}/upload",
                    headers=headers,
                    files=files
                )
                response.raise_for_status()
                return response.json()
        except httpx.HTTPError as e:
            logger.error(f"Tripo upload error: {e}")
            raise
    
    async def create_image_to_3d_task(self, image_token: str, model_version: str = "v1.4") -> Dict[str, Any]:
        """Create an image-to-3D generation task"""
        if not self.api_key or self.api_key == 'your_tripo_api_key_here':
            # Return mock response for demo
            logger.warning("Tripo API key not configured, using mock response")
            return {
                "code": 0,
                "data": {
                    "task_id": f"mock_task_{asyncio.get_event_loop().time()}"
                }
            }
        
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        data = {
            "type": "image_to_model",
            "file": {
                "type": "png",
                "file_token": image_token
            },
            "model_version": model_version
        }
        
        try:
            response = await self.client.post(
                    f"{self.base_url}/task",
                    headers=headers,
                    json=data
                )
                response.raise_for_status()
                return response.json()
        except httpx.HTTPError as e:
            logger.error(f"Tripo API error: {e}")
            raise
    
    async def get_task_status(self, task_id: str) -> Dict[str, Any]:
        """Get the status of a generation task"""
        if not self.api_key or self.api_key == 'your_tripo_api_key_here' or task_id.startswith('mock_task_'):
            # Return mock response for demo
            logger.warning("Tripo API key not configured, using mock response")
            return {
                "code": 0,
                "data": {
                    "task_id": task_id,
                    "status": "success",
                    "progress": 100,
                    "output": {
                        "model": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Avocado/glTF-Binary/Avocado.glb",
                        "preview": "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=400"
                    }
                }
            }
        
        headers = {
            "Authorization": f"Bearer {self.api_key}"
        }
        
        try:
            response = await self.client.get(
                    f"{self.base_url}/task/{task_id}",
                    headers=headers
                )
                response.raise_for_status()
                return response.json()
        except httpx.HTTPError as e:
            logger.error(f"Tripo API error: {e}")
            raise
