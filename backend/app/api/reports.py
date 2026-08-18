import csv
import io
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse, FileResponse
from sqlalchemy.orm import Session
from typing import Optional
from app.database.db import get_db
from app.database.models import AttendanceSession, AttendanceRecord, Student
from app.services.pdf_generator import PDFReportGenerator

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("/daily")
def get_daily_report(date_str: Optional[str] = None, course_class: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(AttendanceSession)
    if date_str:
        query = query.filter(AttendanceSession.date_str == date_str)
    if course_class and course_class != "ALL":
        query = query.filter(AttendanceSession.course_class == course_class)

    sessions = query.all()
    total_enrolled = db.query(Student).count()
    present_total = sum(s.present_count for s in sessions)
    absent_total = max(0, total_enrolled - present_total)

    return {
        "date": date_str or "Today",
        "total_sessions": len(sessions),
        "total_enrolled": total_enrolled,
        "present_count": present_total,
        "absent_count": absent_total,
        "attendance_rate": round((present_total / max(1, total_enrolled)) * 100, 1),
        "sessions": [
            {
                "id": s.id,
                "title": s.session_title,
                "class": s.course_class,
                "present": s.present_count,
                "absent": s.absent_count,
                "status": s.status
            } for s in sessions
        ]
    }

@router.get("/export/csv")
def export_csv(session_id: Optional[int] = None, db: Session = Depends(get_db)):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Student ID", "Student Name", "Class", "Session Date", "Attendance Status", "Confidence Score", "First Detected", "Manual Override"])

    records_query = db.query(AttendanceRecord)
    if session_id:
        records_query = records_query.filter(AttendanceRecord.session_id == session_id)

    records = records_query.all()
    for r in records:
        st = db.query(Student).filter(Student.id == r.student_id).first()
        sess = db.query(AttendanceSession).filter(AttendanceSession.id == r.session_id).first()
        writer.writerow([
            st.student_code if st else r.student_id,
            st.name if st else "Unknown",
            st.course_class if st else "",
            sess.date_str if sess else "",
            r.status,
            f"{int(r.confidence * 100)}%",
            r.first_seen_ts or "-",
            "Yes" if r.is_manual_override else "No"
        ])

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode('utf-8')),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=attendance_report.csv"}
    )

@router.get("/export/pdf")
def export_pdf(session_id: int, db: Session = Depends(get_db)):
    sess = db.query(AttendanceSession).filter(AttendanceSession.id == session_id).first()
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")

    records = db.query(AttendanceRecord).filter(AttendanceRecord.session_id == session_id).all()
    records_list = []
    for r in records:
        st = db.query(Student).filter(Student.id == r.student_id).first()
        records_list.append({
            "student_code": st.student_code if st else str(r.student_id),
            "student_name": st.name if st else "Unknown",
            "course_class": st.course_class if st else sess.course_class,
            "status": r.status,
            "confidence": r.confidence,
            "first_seen_ts": r.first_seen_ts
        })

    session_data = {
        "id": sess.id,
        "course_class": sess.course_class,
        "date_str": sess.date_str,
        "status": sess.status,
        "total_students": sess.total_students,
        "present_count": sess.present_count,
        "absent_count": sess.absent_count,
        "unknown_count": sess.unknown_count
    }

    pdf_path = PDFReportGenerator.generate_attendance_pdf(session_data, records_list)
    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename=f"attendance_report_session_{session_id}.pdf"
    )
