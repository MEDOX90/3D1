from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form
from fastapi.responses import StreamingResponse, FileResponse, JSONResponse
from fastapi.middleware.gzip import GZipMiddleware
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import Optional
from datetime import datetime
import httpx
import asyncio

# Import our services and models
from models import (
    TextTo3DRequest, ImageTo3DRequest, GenerationResponse,
    TaskStatusResponse, HistoryResponse, ModelHistoryItem, ModelRecord
)
from tripo_service import TripoService
from llm_service import LLMService
from cache_service import cache
from model_converter import ModelConverter

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection with optimized settings and safe fallbacks
mongo_url = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
db_name = os.getenv('DB_NAME', 'hitem3d')

client = AsyncIOMotorClient(
    mongo_url,
    maxPoolSize=50,
    minPoolSize=10,
    maxIdleTimeMS=30000
)
db = client[db_name]

# Initialize services
tripo_service = TripoService()
llm_service = LLMService()
model_converter = ModelConverter()

# Use orjson for faster JSON responses when available
try:
    from fastapi.responses import ORJSONResponse  # type: ignore
    DEFAULT_RESPONSE_CLASS = ORJSONResponse
except Exception:
    DEFAULT_RESPONSE_CLASS = JSONResponse

# Create the main app without a prefix
app = FastAPI(
    title="Hitem3D API",
    description="AI-powered 3D model generation - Optimized",
    version="2.0",
    default_response_class=DEFAULT_RESPONSE_CLASS,
)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Add GZip compression middleware
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Create database indexes on startup
@app.on_event("startup")
async def startup_db():
    """Create indexes for better query performance"""
    try:
        # Create indexes
        await db.models.create_index("task_id", unique=True)
        await db.models.create_index("status")
        await db.models.create_index([("created_at", -1)])
        await db.models.create_index([("prompt", "text")])
        logger.info("Database indexes created successfully")
        
        # Start cache cleanup task
        asyncio.create_task(periodic_cache_cleanup())
        logger.info("Cache cleanup task started")
    except Exception as e:
        logger.error(f"Error creating indexes: {e}")

async def periodic_cache_cleanup():
    """Periodic cache cleanup every 5 minutes"""
    while True:
        try:
            await asyncio.sleep(300)  # 5 minutes
            await cache.cleanup_expired()
        except Exception as e:
            logger.error(f"Cache cleanup error: {e}")

# Root endpoint
@api_router.get("/")
async def root():
    return {"message": "Hitem3D API v2.0 - مرحباً بك في واجهة Hitem3D المحسّنة", "version": "2.0"}

# Lightweight health endpoint for readiness/liveness checks
@api_router.get("/health")
async def health():
    try:
        # Ping the database quickly
        await db.command("ping")
        return {"status": "ok"}
    except Exception:
        # Return degraded but 200 to avoid noisy crashloops; ops can read logs
        return {"status": "degraded"}

# Text to 3D endpoint
@api_router.post("/generate/text", response_model=GenerationResponse)
async def generate_from_text(request: TextTo3DRequest):
    """Generate 3D model from Arabic text description"""
    try:
        logger.info(f"Text-to-3D request: {request.prompt}")
        
        # Enhance Arabic prompt using LLM
        enhanced_prompt = await llm_service.enhance_arabic_prompt(request.prompt)
        logger.info(f"Enhanced prompt: {enhanced_prompt}")
        
        # Create Tripo task
        tripo_response = await tripo_service.create_text_to_3d_task(
            prompt=enhanced_prompt,
            model_version=request.model_version
        )
        
        if tripo_response.get("code") != 0:
            raise HTTPException(status_code=500, detail="Failed to create generation task")
        
        tripo_task_id = tripo_response["data"]["task_id"]
        
        # Create record in database
        model_record = ModelRecord(
            task_id=tripo_task_id,
            prompt=request.prompt,
            original_prompt=request.prompt,
            enhanced_prompt=enhanced_prompt,
            model_version=request.model_version,
            texture=request.texture,
            mode=request.mode,
            tripo_task_id=tripo_task_id,
            status="processing"
        )
        
        await db.models.insert_one(model_record.dict())
        logger.info(f"Created task: {tripo_task_id}")
        
        # Invalidate cache
        await cache.delete("stats")
        await cache.delete("history")
        
        return GenerationResponse(
            task_id=tripo_task_id,
            status="processing",
            message="جاري إنشاء النموذج..."
        )
        
    except Exception as e:
        logger.error(f"Error in text-to-3D: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Image to 3D endpoint
@api_router.post("/generate/image", response_model=GenerationResponse)
async def generate_from_image(
    file: UploadFile = File(...),
    model_version: str = Form("v1.4"),
    texture: bool = Form(True),
    mode: str = Form("general")
):
    """Generate 3D model from image"""
    try:
        logger.info(f"Image-to-3D request: {file.filename}")
        
        # Validate file type
        allowed_types = ["image/jpeg", "image/jpg", "image/png", "image/webp"]
        if file.content_type not in allowed_types:
            raise HTTPException(status_code=400, detail="Invalid file type. Allowed: JPG, PNG, WebP")
        
        # Read file content
        file_content = await file.read()
        
        # Check file size (20MB limit)
        if len(file_content) > 20 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File size exceeds 20MB limit")
        
        # Upload to Tripo
        upload_response = await tripo_service.upload_image(
            file_content=file_content,
            filename=file.filename,
            content_type=file.content_type
        )
        
        if upload_response.get("code") != 0:
            raise HTTPException(status_code=500, detail="Failed to upload image")
        
        image_token = upload_response["data"]["image_token"]
        
        # Create Tripo task
        tripo_response = await tripo_service.create_image_to_3d_task(
            image_token=image_token,
            model_version=model_version
        )
        
        if tripo_response.get("code") != 0:
            raise HTTPException(status_code=500, detail="Failed to create generation task")
        
        tripo_task_id = tripo_response["data"]["task_id"]
        
        # Create record in database
        model_record = ModelRecord(
            task_id=tripo_task_id,
            prompt=f"من صورة: {file.filename}",
            model_version=model_version,
            texture=texture,
            mode=mode,
            tripo_task_id=tripo_task_id,
            status="processing"
        )
        
        await db.models.insert_one(model_record.dict())
        logger.info(f"Created image task: {tripo_task_id}")
        
        # Invalidate cache
        await cache.delete("stats")
        await cache.delete("history")
        
        return GenerationResponse(
            task_id=tripo_task_id,
            status="processing",
            message="جاري إنشاء النموذج من الصورة..."
        )
        
    except Exception as e:
        logger.error(f"Error in image-to-3D: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Get task status endpoint with caching
@api_router.get("/task/{task_id}", response_model=TaskStatusResponse)
async def get_task_status(task_id: str):
    """Get the status of a generation task"""
    try:
        # Try cache first for completed tasks
        cache_key = f"task:{task_id}"
        cached = await cache.get(cache_key)
        if cached and cached.get("status") in ["success", "failed"]:
            return TaskStatusResponse(**cached)
        
        # Get from database
        record = await db.models.find_one({"task_id": task_id})
        
        if not record:
            raise HTTPException(status_code=404, detail="Task not found")
        
        # Get status from Tripo
        tripo_response = await tripo_service.get_task_status(task_id)
        
        if tripo_response.get("code") == 0:
            data = tripo_response["data"]
            status = data.get("status", "processing")
            progress = data.get("progress", 0)
            
            # Update database record
            update_data = {
                "status": status,
                "progress": progress,
                "updated_at": datetime.utcnow()
            }
            
            if status == "success":
                output = data.get("output", {})
                update_data["model_url"] = output.get("model")
                update_data["preview_url"] = output.get("preview")
            elif status == "failed":
                update_data["error_message"] = data.get("error", {}).get("message")
            
            await db.models.update_one(
                {"task_id": task_id},
                {"$set": update_data}
            )
            
            # Get updated record
            record = await db.models.find_one({"task_id": task_id})
        
        response_data = {
            "task_id": task_id,
            "status": record.get("status", "processing"),
            "progress": record.get("progress", 0),
            "model_url": record.get("model_url"),
            "preview_url": record.get("preview_url"),
            "created_at": record.get("created_at").isoformat(),
            "prompt": record.get("prompt")
        }
        
        # Cache completed tasks
        if response_data["status"] in ["success", "failed"]:
            await cache.set(cache_key, response_data, ttl_seconds=3600)
        
        return TaskStatusResponse(**response_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting task status: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Get history endpoint with caching
@api_router.get("/history", response_model=HistoryResponse)
async def get_history(limit: int = 50, skip: int = 0):
    """Get generation history with pagination"""
    try:
        cache_key = f"history:{limit}:{skip}"
        cached = await cache.get(cache_key)
        if cached:
            return HistoryResponse(**cached)
        
        records = await db.models.find().sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
        
        models = [
            ModelHistoryItem(
                id=record["id"],
                task_id=record["task_id"],
                prompt=record.get("prompt"),
                model_url=record.get("model_url"),
                preview_url=record.get("preview_url"),
                status=record.get("status", "pending"),
                created_at=record.get("created_at").isoformat()
            )
            for record in records
        ]
        
        result = {"models": models}
        await cache.set(cache_key, result, ttl_seconds=60)
        
        return HistoryResponse(models=models)
        
    except Exception as e:
        logger.error(f"Error getting history: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Download model endpoint with multi-format support
@api_router.get("/download/{task_id}")
async def download_model(task_id: str, format: str = "glb"):
    """
    Download 3D model in different formats
    Supported formats: glb (default), obj, fbx
    """
    try:
        # Validate format
        format = format.lower()
        if format not in ["glb", "obj", "fbx"]:
            raise HTTPException(status_code=400, detail="Invalid format. Supported: glb, obj, fbx")
        
        # Check cache first
        cache_key = f"download:{task_id}:{format}"
        cached = await cache.get(cache_key)
        
        record = await db.models.find_one({"task_id": task_id})
        
        if not record:
            raise HTTPException(status_code=404, detail="Task not found")
        
        model_url = record.get("model_url")
        if not model_url:
            raise HTTPException(status_code=404, detail="Model not ready yet")
        
        # Download the original GLB model with timeout
        async with httpx.AsyncClient(timeout=60.0, http2=True) as client:
            response = await client.get(model_url)
            response.raise_for_status()
            glb_data = response.content
        
        # Handle format conversion
        if format == "glb":
            # Return GLB directly (fastest)
            return StreamingResponse(
                iter([glb_data]),
                media_type="model/gltf-binary",
                headers={
                    "Content-Disposition": f"attachment; filename=model_{task_id}.glb",
                    "Cache-Control": "public, max-age=3600",
                    "Content-Length": str(len(glb_data))
                }
            )
        
        elif format == "obj":
            # Convert to OBJ
            try:
                obj_data, mtl_data, texture = await model_converter.convert_glb_to_obj(glb_data)
                
                # For simplicity, return just the OBJ file
                # In production, you might want to return a ZIP with OBJ + MTL + textures
                return StreamingResponse(
                    iter([obj_data]),
                    media_type="text/plain",
                    headers={
                        "Content-Disposition": f"attachment; filename=model_{task_id}.obj",
                        "Cache-Control": "public, max-age=3600",
                        "Content-Length": str(len(obj_data))
                    }
                )
            except Exception as e:
                logger.error(f"OBJ conversion failed: {e}")
                raise HTTPException(status_code=500, detail=f"Failed to convert to OBJ: {str(e)}")
        
        elif format == "fbx":
            # Convert to FBX
            try:
                fbx_data = await model_converter.convert_glb_to_fbx(glb_data)
                
                return StreamingResponse(
                    iter([fbx_data]),
                    media_type="application/octet-stream",
                    headers={
                        "Content-Disposition": f"attachment; filename=model_{task_id}.fbx",
                        "Cache-Control": "public, max-age=3600",
                        "Content-Length": str(len(fbx_data))
                    }
                )
            except Exception as e:
                logger.error(f"FBX conversion failed: {e}")
                raise HTTPException(status_code=500, detail=f"Failed to convert to FBX: {str(e)}")
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error downloading model: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Delete model endpoint
@api_router.delete("/model/{task_id}")
async def delete_model(task_id: str):
    """Delete a model from history"""
    try:
        result = await db.models.delete_one({"task_id": task_id})
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Model not found")
        
        logger.info(f"Deleted model: {task_id}")
        
        # Invalidate cache
        await cache.delete(f"task:{task_id}")
        await cache.delete("stats")
        await cache.delete("history")
        
        return {"message": "تم حذف النموذج بنجاح", "task_id": task_id}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting model: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Update model prompt endpoint
@api_router.put("/model/{task_id}")
async def update_model(task_id: str, prompt: str):
    """Update model prompt/description"""
    try:
        result = await db.models.update_one(
            {"task_id": task_id},
            {"$set": {"prompt": prompt, "updated_at": datetime.utcnow()}}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Model not found")
        
        logger.info(f"Updated model prompt: {task_id}")
        
        # Invalidate cache
        await cache.delete(f"task:{task_id}")
        
        return {"message": "تم تحديث الوصف بنجاح", "task_id": task_id}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating model: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Search models endpoint with caching
@api_router.get("/search")
async def search_models(
    q: Optional[str] = None,
    status: Optional[str] = None,
    limit: int = 50,
    skip: int = 0
):
    """Search and filter models with pagination"""
    try:
        cache_key = f"search:{q}:{status}:{limit}:{skip}"
        cached = await cache.get(cache_key)
        if cached:
            return HistoryResponse(**cached)
        
        query = {}
        
        if q:
            # Search in prompt field using regex
            query["prompt"] = {"$regex": q, "$options": "i"}
        
        if status:
            query["status"] = status
        
        records = await db.models.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
        
        models = [
            ModelHistoryItem(
                id=record["id"],
                task_id=record["task_id"],
                prompt=record.get("prompt"),
                model_url=record.get("model_url"),
                preview_url=record.get("preview_url"),
                status=record.get("status", "pending"),
                created_at=record.get("created_at").isoformat()
            )
            for record in records
        ]
        
        result = {"models": models}
        await cache.set(cache_key, result, ttl_seconds=120)
        
        return HistoryResponse(models=models)
        
    except Exception as e:
        logger.error(f"Error searching models: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Get model information endpoint
@api_router.get("/model/{task_id}/info")
async def get_model_info(task_id: str):
    """Get 3D model information (vertices, faces, etc.)"""
    try:
        record = await db.models.find_one({"task_id": task_id})
        
        if not record:
            raise HTTPException(status_code=404, detail="Task not found")
        
        model_url = record.get("model_url")
        if not model_url:
            raise HTTPException(status_code=404, detail="Model not ready yet")
        
        # Download model
        async with httpx.AsyncClient(timeout=30.0, http2=True) as client:
            response = await client.get(model_url)
            response.raise_for_status()
            glb_data = response.content
        
        # Get model info
        info = await model_converter.get_model_info(glb_data)
        
        return {
            "task_id": task_id,
            "file_size": len(glb_data),
            "file_size_mb": round(len(glb_data) / (1024 * 1024), 2),
            **info
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting model info: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Get statistics endpoint with caching
@api_router.get("/stats")
async def get_statistics():
    """Get generation statistics"""
    try:
        # Try cache first
        cached = await cache.get("stats")
        if cached:
            return cached
        
        # Aggregate stats in a single query for better performance
        pipeline = [
            {
                "$facet": {
                    "total": [{"$count": "count"}],
                    "completed": [
                        {"$match": {"status": {"$in": ["success", "completed"]}}},
                        {"$count": "count"}
                    ],
                    "processing": [
                        {"$match": {"status": "processing"}},
                        {"$count": "count"}
                    ],
                    "failed": [
                        {"$match": {"status": "failed"}},
                        {"$count": "count"}
                    ],
                    "recent": [
                        {"$match": {
                            "created_at": {
                                "$gte": datetime.utcnow() - __import__('datetime').timedelta(days=7)
                            }
                        }},
                        {"$count": "count"}
                    ]
                }
            }
        ]
        
        result = await db.models.aggregate(pipeline).to_list(1)
        
        if result:
            data = result[0]
            stats = {
                "total": data["total"][0]["count"] if data["total"] else 0,
                "completed": data["completed"][0]["count"] if data["completed"] else 0,
                "processing": data["processing"][0]["count"] if data["processing"] else 0,
                "failed": data["failed"][0]["count"] if data["failed"] else 0,
                "recent_week": data["recent"][0]["count"] if data["recent"] else 0
            }
        else:
            stats = {
                "total": 0,
                "completed": 0,
                "processing": 0,
                "failed": 0,
                "recent_week": 0
            }
        
        # Cache for 2 minutes
        await cache.set("stats", stats, ttl_seconds=120)
        
        return stats
        
    except Exception as e:
        logger.error(f"Error getting statistics: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
    await cache.clear()
    logger.info("Application shutdown complete")
