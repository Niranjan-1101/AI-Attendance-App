import os

class Settings:
    PROJECT_NAME: str = "AI Face Recognition Attendance System"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "super-secret-key-change-in-production-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    BASE_DIR: str = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    DATA_DIR: str = os.path.join(BASE_DIR, "data")
    UPLOADS_DIR: str = os.path.join(DATA_DIR, "uploads")
    CROPS_DIR: str = os.path.join(DATA_DIR, "crops")
    VIDEOS_DIR: str = os.path.join(DATA_DIR, "videos")
    REPORTS_DIR: str = os.path.join(DATA_DIR, "reports")
    DATABASE_URL: str = f"sqlite:///{os.path.join(DATA_DIR, 'attendance.db')}"

    # Default Recognition Hyperparameters
    RECOGNITION_THRESHOLD: float = 0.45  # Cosine similarity cutoff
    MIN_CONFIRMATION_FRAMES: int = 5    # Minimum tracked frames to confirm presence
    PROCESS_FPS: int = 5                # Video frame sampling frequency
    FACE_MATCH_SIMILARITY_STRICT: float = 0.65

settings = Settings()

# Ensure directories exist
for path in [settings.DATA_DIR, settings.UPLOADS_DIR, settings.CROPS_DIR, settings.VIDEOS_DIR, settings.REPORTS_DIR]:
    os.makedirs(path, exist_ok=True)
