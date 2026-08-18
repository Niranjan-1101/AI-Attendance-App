from fastapi import APIRouter
from pydantic import BaseModel
from app.core.config import settings

router = APIRouter(prefix="/settings", tags=["Settings"])

class SettingsUpdate(BaseModel):
    recognition_threshold: float
    min_confirmation_frames: int
    process_fps: int

@router.get("")
def get_settings():
    return {
        "recognition_threshold": settings.RECOGNITION_THRESHOLD,
        "min_confirmation_frames": settings.MIN_CONFIRMATION_FRAMES,
        "process_fps": settings.PROCESS_FPS,
        "face_model": "ArcFace / InsightFace 512D (ONNX Runtime)"
    }

@router.put("")
def update_settings(payload: SettingsUpdate):
    settings.RECOGNITION_THRESHOLD = payload.recognition_threshold
    settings.MIN_CONFIRMATION_FRAMES = payload.min_confirmation_frames
    settings.PROCESS_FPS = payload.process_fps
    return {
        "message": "Settings updated successfully",
        "recognition_threshold": settings.RECOGNITION_THRESHOLD,
        "min_confirmation_frames": settings.MIN_CONFIRMATION_FRAMES,
        "process_fps": settings.PROCESS_FPS
    }
