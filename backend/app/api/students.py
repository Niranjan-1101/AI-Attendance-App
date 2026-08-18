import os
import cv2
import uuid
import numpy as np
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, status, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database.db import get_db
from app.database.models import Student, FaceEmbedding, AuditLog
from app.schemas.schemas import StudentResponse, StudentCreate, StudentUpdate
from app.services.face_detection import face_detector
from app.services.face_recognition import arcface_recognizer
from app.core.config import settings

router = APIRouter(prefix="/students", tags=["Students"])

@router.get("", response_model=List[StudentResponse])
def get_students(course_class: Optional[str] = None, search: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Student)
    if course_class and course_class != "ALL":
        query = query.filter(Student.course_class == course_class)
    if search:
        pattern = f"%{search}%"
        query = query.filter((Student.name.like(pattern)) | (Student.student_code.like(pattern)))
    return query.order_by(Student.student_code.asc()).all()

@router.get("/{student_id}", response_model=StudentResponse)
def get_student(student_id: int, db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.post("", response_model=StudentResponse)
def create_student(
    student_code: str = Form(...),
    name: str = Form(...),
    course_class: str = Form(...),
    email: Optional[str] = Form(None),
    photo: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db)
):
    # Check duplicate student code
    existing = db.query(Student).filter(Student.student_code == student_code).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Student ID '{student_code}' already exists")

    student = Student(
        student_code=student_code,
        name=name,
        course_class=course_class,
        email=email
    )
    db.add(student)
    db.commit()
    db.refresh(student)

    # Process photo if provided
    if photo:
        _process_and_save_photo(student, photo, db)

    return student

@router.put("/{student_id}", response_model=StudentResponse)
def update_student(student_id: int, update_data: StudentUpdate, db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    if update_data.name:
        student.name = update_data.name
    if update_data.course_class:
        student.course_class = update_data.course_class
    if update_data.email is not None:
        student.email = update_data.email
    if update_data.student_code:
        student.student_code = update_data.student_code

    db.commit()
    db.refresh(student)
    return student

@router.delete("/{student_id}")
def delete_student(student_id: int, db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Audit log
    audit = AuditLog(
        user_id="teacher",
        action="DELETE_STUDENT",
        details=f"Deleted student ID {student.student_code} ({student.name})"
    )
    db.add(audit)
    db.delete(student)
    db.commit()
    return {"message": f"Student {student_id} deleted successfully"}

@router.post("/{student_id}/photo", response_model=StudentResponse)
def upload_student_photo(student_id: int, photo: UploadFile = File(...), db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    _process_and_save_photo(student, photo, db)
    return student

def _process_and_save_photo(student: Student, photo: UploadFile, db: Session):
    contents = photo.file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        raise HTTPException(status_code=400, detail="Invalid image file format")

    # Detect faces
    detections = face_detector.detect_faces(img)

    if len(detections) == 0:
        raise HTTPException(status_code=400, detail="No face detected in photo. Please upload a clear photo of student's face.")
    elif len(detections) > 1:
        raise HTTPException(status_code=400, detail=f"Multiple faces ({len(detections)}) detected. Please upload a photo containing only ONE student.")

    det = detections[0]
    crop = det['crop']

    # Generate 512D ArcFace embedding vector
    embedding_vec = arcface_recognizer.extract_embedding(crop).tolist()

    # Save photo file
    ext = os.path.splitext(photo.filename)[1] or ".jpg"
    filename = f"student_{student.id}_{uuid.uuid4().hex[:6]}{ext}"
    filepath = os.path.join(settings.UPLOADS_DIR, filename)
    cv2.imwrite(filepath, img)

    student.photo_url = f"/static/uploads/{filename}"

    # Remove existing embeddings for student
    db.query(FaceEmbedding).filter(FaceEmbedding.student_id == student.id).delete()
    
    # Store embedding
    face_emb = FaceEmbedding(
        student_id=student.id,
        face_bbox=str(det['bbox'])
    )
    face_emb.set_vector(embedding_vec)
    db.add(face_emb)

    # Audit log
    audit = AuditLog(
        user_id="teacher",
        action="REGISTER_STUDENT_PHOTO",
        details=f"Registered ArcFace face embedding for student {student.student_code} ({student.name})"
    )
    db.add(audit)

    db.commit()
    db.refresh(student)
