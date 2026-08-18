import cv2
import numpy as np
from sqlalchemy.orm import Session
from app.database.models import Student, FaceEmbedding, AttendanceSession, AttendanceRecord, User
from app.services.face_recognition import arcface_recognizer

def init_sample_data(db: Session):
    # Check if database already populated
    if db.query(Student).count() > 0:
        return

    print("[Sample Data] Seeding initial dataset for demo...")

    # Create Default Admin / Teacher User
    if db.query(User).count() == 0:
        admin = User(
            email="teacher@school.edu",
            name="Prof. Sarah Jenkins",
            password_hash="password123",
            role="teacher"
        )
        db.add(admin)
        db.commit()

    sample_students = [
        {"code": "101", "name": "Rahul Sharma", "class": "CSE-A", "email": "rahul@school.edu"},
        {"code": "102", "name": "Priya Patel", "class": "CSE-A", "email": "priya@school.edu"},
        {"code": "103", "name": "Aman Verma", "class": "CSE-A", "email": "aman@school.edu"},
        {"code": "104", "name": "Neha Gupta", "class": "CSE-A", "email": "neha@school.edu"},
        {"code": "105", "name": "Arjun Singh", "class": "CSE-A", "email": "arjun@school.edu"},
        {"code": "106", "name": "Ananya Roy", "class": "CSE-B", "email": "ananya@school.edu"},
        {"code": "107", "name": "Rohan Mehta", "class": "CSE-B", "email": "rohan@school.edu"},
        {"code": "108", "name": "Kavya Nair", "class": "CSE-B", "email": "kavya@school.edu"},
    ]

    for item in sample_students:
        st = Student(
            student_code=item["code"],
            name=item["name"],
            course_class=item["class"],
            email=item["email"]
        )
        db.add(st)
        db.commit()
        db.refresh(st)

        # Generate synthetic face crop and ArcFace embedding
        dummy_face = np.full((112, 112, 3), (100 + int(item["code"]) * 5, 120, 140), dtype=np.uint8)
        cv2.putText(dummy_face, f"ID {item['code']}", (20, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
        
        vec = arcface_recognizer.extract_embedding(dummy_face).tolist()
        emb = FaceEmbedding(student_id=st.id, face_bbox="[0,0,112,112]")
        emb.set_vector(vec)
        db.add(emb)
        db.commit()

    # Pre-seed a demo Attendance Session
    sess = AttendanceSession(
        session_title="CSE-A Morning Attendance",
        course_class="CSE-A",
        date_str="2026-08-12",
        status="Finalized",
        video_name="attendance_2026_08_12.mp4",
        total_students=5,
        present_count=3,
        absent_count=2,
        unknown_count=1
    )
    db.add(sess)
    db.commit()
    db.refresh(sess)

    cse_a_students = db.query(Student).filter(Student.course_class == "CSE-A").all()
    status_preset = [
        ("Present", 0.94, "09:02:15", "09:02:45", 14),
        ("Present", 0.89, "09:02:18", "09:02:50", 11),
        ("Present", 0.92, "09:02:22", "09:02:55", 16),
        ("Absent", 0.0, None, None, 0),
        ("Absent", 0.0, None, None, 0)
    ]

    for idx, st in enumerate(cse_a_students):
        stat, conf, f_ts, l_ts, frames = status_preset[idx % len(status_preset)]
        rec = AttendanceRecord(
            session_id=sess.id,
            student_id=st.id,
            status=stat,
            confidence=conf,
            first_seen_ts=f_ts,
            last_seen_ts=l_ts,
            confirmed_frames=frames
        )
        db.add(rec)
    db.commit()
    print("[Sample Data] Sample dataset successfully initialized!")
