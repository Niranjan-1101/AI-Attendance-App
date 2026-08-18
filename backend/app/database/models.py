import datetime
import json
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from app.database.db import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="teacher")  # admin, teacher
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    student_code = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=False, index=True)
    course_class = Column(String(100), nullable=False, index=True)
    email = Column(String(255), nullable=True)
    photo_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    embeddings = relationship("FaceEmbedding", back_populates="student", cascade="all, delete-orphan")
    attendance_records = relationship("AttendanceRecord", back_populates="student")

class FaceEmbedding(Base):
    __tablename__ = "face_embeddings"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    embedding_vector = Column(Text, nullable=False)  # JSON serialized array of 512 floats
    face_bbox = Column(String(100), nullable=True)   # JSON [x, y, w, h]
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    student = relationship("Student", back_populates="embeddings")

    def set_vector(self, vec_list):
        self.embedding_vector = json.dumps(vec_list)

    def get_vector(self):
        return json.loads(self.embedding_vector) if self.embedding_vector else []

class AttendanceSession(Base):
    __tablename__ = "attendance_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_title = Column(String(255), nullable=False)
    course_class = Column(String(100), nullable=False, index=True)
    date_str = Column(String(20), nullable=False, index=True)  # YYYY-MM-DD
    status = Column(String(50), default="Processing")          # Processing, Finalized, Draft
    video_name = Column(String(255), nullable=True)
    total_students = Column(Integer, default=0)
    present_count = Column(Integer, default=0)
    absent_count = Column(Integer, default=0)
    unknown_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    records = relationship("AttendanceRecord", back_populates="session", cascade="all, delete-orphan")
    recognition_events = relationship("RecognitionEvent", back_populates="session", cascade="all, delete-orphan")
    unknown_faces = relationship("UnknownFace", back_populates="session", cascade="all, delete-orphan")

class AttendanceRecord(Base):
    __tablename__ = "attendance_records"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("attendance_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(50), default="Absent")  # Present, Absent, Late
    confidence = Column(Float, default=0.0)
    first_seen_ts = Column(String(50), nullable=True)
    last_seen_ts = Column(String(50), nullable=True)
    confirmed_frames = Column(Integer, default=0)
    is_manual_override = Column(Boolean, default=False)
    override_reason = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    session = relationship("AttendanceSession", back_populates="records")
    student = relationship("Student", back_populates="attendance_records")

class RecognitionEvent(Base):
    __tablename__ = "recognition_events"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("attendance_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=True)
    track_id = Column(Integer, nullable=False)
    timestamp_sec = Column(Float, nullable=False)
    confidence = Column(Float, nullable=False)
    face_crop_url = Column(String(500), nullable=True)
    frame_index = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    session = relationship("AttendanceSession", back_populates="recognition_events")

class UnknownFace(Base):
    __tablename__ = "unknown_faces"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("attendance_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    track_id = Column(Integer, nullable=False)
    timestamp_sec = Column(Float, nullable=False)
    best_match_similarity = Column(Float, default=0.0)
    face_crop_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    session = relationship("AttendanceSession", back_populates="unknown_faces")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(100), default="system")
    action = Column(String(100), nullable=False)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
