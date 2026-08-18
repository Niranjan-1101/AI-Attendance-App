from pydantic import BaseModel, ConfigDict, EmailStr
from typing import List, Optional
from datetime import datetime

class LoginRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_name: str
    user_email: str

class StudentBase(BaseModel):
    student_code: str
    name: str
    course_class: str
    email: Optional[str] = None

class StudentCreate(StudentBase):
    pass

class StudentUpdate(BaseModel):
    student_code: Optional[str] = None
    name: Optional[str] = None
    course_class: Optional[str] = None
    email: Optional[str] = None

class StudentResponse(StudentBase):
    id: int
    photo_url: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class AttendanceRecordResponse(BaseModel):
    id: int
    session_id: int
    student_id: int
    student_code: str
    student_name: str
    student_photo: Optional[str] = None
    course_class: str
    status: str  # Present, Absent, Late
    confidence: float
    first_seen_ts: Optional[str] = None
    last_seen_ts: Optional[str] = None
    confirmed_frames: int
    is_manual_override: bool

    model_config = ConfigDict(from_attributes=True)

class AttendanceSessionResponse(BaseModel):
    id: int
    session_title: str
    course_class: str
    date_str: str
    status: str
    video_name: Optional[str] = None
    total_students: int
    present_count: int
    absent_count: int
    unknown_count: int
    created_at: datetime
    records: Optional[List[AttendanceRecordResponse]] = None

    model_config = ConfigDict(from_attributes=True)

class RecordUpdate(BaseModel):
    status: str
    override_reason: Optional[str] = "Manual teacher edit"

class ProcessingJobProgress(BaseModel):
    job_id: str
    status: str  # QUEUED, UPLOADING, PROCESSING, COMPLETED, FAILED
    progress_percent: float
    message: str
    faces_detected: int = 0
    students_recognized: int = 0
    unknown_faces: int = 0
    session_id: Optional[int] = None
