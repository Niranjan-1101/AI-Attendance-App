import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.database.db import Base, engine, SessionLocal
from app.api import auth, students, attendance, reports, settings as settings_api
from app.sample_data import init_sample_data

# Initialize DB tables
Base.metadata.create_all(bind=engine)

# Seed initial sample database
db = SessionLocal()
try:
    init_sample_data(db)
finally:
    db.close()

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="FastAPI Backend for AI Student Attendance System with ArcFace/InsightFace and ByteTrack",
    version="1.0.0"
)

# CORS middleware for React Native mobile & Web access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static file routes for student photos and crops
app.mount("/static", StaticFiles(directory=settings.DATA_DIR), name="static")

# Register API Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(students.router, prefix=settings.API_V1_STR)
app.include_router(attendance.router, prefix=settings.API_V1_STR)
app.include_router(reports.router, prefix=settings.API_V1_STR)
app.include_router(settings_api.router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "api_docs": "/docs",
        "model": "ArcFace / InsightFace 512D (ONNX Runtime)"
    }
