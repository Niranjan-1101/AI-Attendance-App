import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database.db import get_db
from app.database.models import AttendanceSession, AttendanceRecord, Student, AuditLog
from app.schemas.schemas import AttendanceSessionResponse, AttendanceRecordResponse, ProcessingJobProgress, RecordUpdate
from app.services.video_processor import VideoProcessor, JOBS_STATUS
from app.core.config import settings

router = APIRouter(prefix="/attendance", tags=["Attendance"])

@router.post("/video", response_model=ProcessingJobProgress)
def upload_attendance_video(
    video: UploadFile = File(...),
    course_class: str = Form("CSE-A"),
    threshold: Optional[float] = Form(None),
    min_frames: Optional[int] = Form(None),
    db: Session = Depends(get_db)
):
    ext = os.path.splitext(video.filename)[1].lower()
    if ext not in ['.mp4', '.avi', '.mov', '.mkv', '.webm']:
        raise HTTPException(status_code=400, detail="Unsupported video format. Please upload MP4, AVI, MOV, or WEBM.")

    filename = f"vid_{uuid.uuid4().hex[:8]}_{video.filename}"
    filepath = os.path.join(settings.VIDEOS_DIR, filename)

    with open(filepath, "wb") as f:
        f.write(video.file.read())

    job_id = VideoProcessor.start_video_job(
        video_path=filepath,
        course_class=course_class,
        threshold=threshold,
        min_frames=min_frames
    )

    return JOBS_STATUS[job_id]

@router.get("/jobs/{job_id}", response_model=ProcessingJobProgress)
def get_job_progress(job_id: str):
    if job_id not in JOBS_STATUS:
        raise HTTPException(status_code=404, detail="Job ID not found")
    return JOBS_STATUS[job_id]

@router.get("/sessions", response_model=List[AttendanceSessionResponse])
def get_attendance_sessions(course_class: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(AttendanceSession)
    if course_class and course_class != "ALL":
        query = query.filter(AttendanceSession.course_class == course_class)
    sessions = query.order_by(AttendanceSession.created_at.desc()).all()

    results = []
    for sess in sessions:
        records = db.query(AttendanceRecord).filter(AttendanceRecord.session_id == sess.id).all()
        formatted_records = []
        for r in records:
            st = db.query(Student).filter(Student.id == r.student_id).first()
            formatted_records.append({
                "id": r.id,
                "session_id": r.session_id,
                "student_id": r.student_id,
                "student_code": st.student_code if st else f"ID_{r.student_id}",
                "student_name": st.name if st else "Unknown",
                "student_photo": st.photo_url if st else None,
                "course_class": st.course_class if st else sess.course_class,
                "status": r.status,
                "confidence": r.confidence,
                "first_seen_ts": r.first_seen_ts,
                "last_seen_ts": r.last_seen_ts,
                "confirmed_frames": r.confirmed_frames,
                "is_manual_override": r.is_manual_override
            })

        results.append({
            "id": sess.id,
            "session_title": sess.session_title,
            "course_class": sess.course_class,
            "date_str": sess.date_str,
            "status": sess.status,
            "video_name": sess.video_name,
            "total_students": sess.total_students,
            "present_count": sess.present_count,
            "absent_count": sess.absent_count,
            "unknown_count": sess.unknown_count,
            "created_at": sess.created_at,
            "records": formatted_records
        })

    return results

@router.get("/sessions/{session_id}", response_model=AttendanceSessionResponse)
def get_session_details(session_id: int, db: Session = Depends(get_db)):
    session = db.query(AttendanceSession).filter(AttendanceSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Attendance session not found")

    records = db.query(AttendanceRecord).filter(AttendanceRecord.session_id == session_id).all()
    formatted_records = []
    for r in records:
        st = db.query(Student).filter(Student.id == r.student_id).first()
        formatted_records.append({
            "id": r.id,
            "session_id": r.session_id,
            "student_id": r.student_id,
            "student_code": st.student_code if st else f"ID_{r.student_id}",
            "student_name": st.name if st else "Unknown",
            "student_photo": st.photo_url if st else None,
            "course_class": st.course_class if st else session.course_class,
            "status": r.status,
            "confidence": r.confidence,
            "first_seen_ts": r.first_seen_ts,
            "last_seen_ts": r.last_seen_ts,
            "confirmed_frames": r.confirmed_frames,
            "is_manual_override": r.is_manual_override
        })

    return {
        "id": session.id,
        "session_title": session.session_title,
        "course_class": session.course_class,
        "date_str": session.date_str,
        "status": session.status,
        "video_name": session.video_name,
        "total_students": session.total_students,
        "present_count": session.present_count,
        "absent_count": session.absent_count,
        "unknown_count": session.unknown_count,
        "created_at": session.created_at,
        "records": formatted_records
    }

@router.put("/records/{record_id}", response_model=AttendanceRecordResponse)
def update_attendance_record(record_id: int, payload: RecordUpdate, db: Session = Depends(get_db)):
    record = db.query(AttendanceRecord).filter(AttendanceRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    old_status = record.status
    record.status = payload.status
    record.is_manual_override = True
    record.override_reason = payload.override_reason or "Teacher manual review edit"
    db.commit()

    session = db.query(AttendanceSession).filter(AttendanceSession.id == record.session_id).first()
    if session:
        session.present_count = db.query(AttendanceRecord).filter(
            AttendanceRecord.session_id == session.id, AttendanceRecord.status == "Present"
        ).count()
        session.absent_count = db.query(AttendanceRecord).filter(
            AttendanceRecord.session_id == session.id, AttendanceRecord.status == "Absent"
        ).count()
        db.commit()

    st = db.query(Student).filter(Student.id == record.student_id).first()
    audit = AuditLog(
        user_id="teacher",
        action="MANUAL_OVERRIDE_ATTENDANCE",
        details=f"Changed student {st.student_code if st else record.student_id} status from {old_status} to {payload.status}. Reason: {record.override_reason}"
    )
    db.add(audit)
    db.commit()

    return {
        "id": record.id,
        "session_id": record.session_id,
        "student_id": record.student_id,
        "student_code": st.student_code if st else f"ID_{record.student_id}",
        "student_name": st.name if st else "Unknown",
        "student_photo": st.photo_url if st else None,
        "course_class": st.course_class if st else "",
        "status": record.status,
        "confidence": record.confidence,
        "first_seen_ts": record.first_seen_ts,
        "last_seen_ts": record.last_seen_ts,
        "confirmed_frames": record.confirmed_frames,
        "is_manual_override": record.is_manual_override
    }
