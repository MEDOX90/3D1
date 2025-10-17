from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
import uuid

# Request Models
class TextTo3DRequest(BaseModel):
    prompt: str = Field(..., min_length=1, description="Text description in Arabic")
    model_version: str = Field(default="v2.0", description="Tripo model version")
    texture: bool = Field(default=True, description="Enable texture")
    mode: str = Field(default="general", description="Generation mode")

class ImageTo3DRequest(BaseModel):
    model_version: str = Field(default="v1.4", description="Tripo model version")
    texture: bool = Field(default=True, description="Enable texture")
    mode: str = Field(default="general", description="Generation mode")

# Response Models
class GenerationResponse(BaseModel):
    task_id: str
    status: str
    message: str

class TaskStatusResponse(BaseModel):
    task_id: str
    status: str
    progress: int
    model_url: Optional[str] = None
    preview_url: Optional[str] = None
    created_at: str
    prompt: Optional[str] = None

class ModelHistoryItem(BaseModel):
    id: str
    task_id: str
    prompt: Optional[str] = None
    model_url: Optional[str] = None
    preview_url: Optional[str] = None
    status: str
    created_at: str

class HistoryResponse(BaseModel):
    models: List[ModelHistoryItem]

# Database Model
class ModelRecord(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    task_id: str
    prompt: Optional[str] = None
    original_prompt: Optional[str] = None
    enhanced_prompt: Optional[str] = None
    model_version: str
    texture: bool
    mode: str
    status: str = "pending"
    progress: int = 0
    model_url: Optional[str] = None
    preview_url: Optional[str] = None
    tripo_task_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    error_message: Optional[str] = None
