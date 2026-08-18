import os
import cv2
import uuid
import time
import datetime
import threading
from typing import Dict, Any
from sqlalchemy.orm import Session
from app.core.config import settings
from app.database.db import SessionLocal
from app.database.models import (
    Student, FaceEmbedding, AttendanceSession, AttendanceRecord,
    RecognitionEvent, UnknownFace, AuditLog
)
from app.services.face_detection import face_detector
from app.services.face_recognition import arcface_recognizer
from app.services.tracker import FaceTracker

# In-memory dictionary tracking job status
JOBS_STATUS: Dict[str, Dict[str, Any]] = {}

class VideoProcessor:
    @staticmethod
    def start_video_job(video_path: str, course_class: str, threshold: float = None, min_frames: int = None) -> str:
        job_id = str(uuid.uuid4())
        rec_threshold = threshold if threshold is not None else settings.RECOGNITION_THRESHOLD
        min_confirm = min_frames if min_frames is not None else settings.MIN_CONFIRMATION_FRAMES

        JOBS_STATUS[job_id] = {
            "job_id": job_id,
            "status": "UPLOADING",
            "progress_percent": 10.0,
            "message": "Initializing video scanner worker...",
            "faces_detected": 0,
            "students_recognized": 0,
            "unknown_faces": 0,
            "session_id": None
        }

        # Spawn background processing thread
        thread = threading.Thread(
            target=VideoProcessor._process_worker,
            args=(job_id, video_path, course_class, rec_threshold, min_confirm),
            daemon=True
        )
        thread.start()
        return job_id

    @staticmethod
    def _process_worker(job_id: str, video_path: str, course_class: str, threshold: float, min_frames: int):
        db: Session = SessionLocal()
        try:
            JOBS_STATUS[job_id]["status"] = "PROCESSING"
            JOBS_STATUS[job_id]["progress_percent"] = 20.0
            JOBS_STATUS[job_id]["message"] = "Loading video file and student embeddings database..."

            # 1. Fetch registered students and their embeddings
            registered_students = db.query(Student).all()
            if course_class and course_class != "ALL":
                filtered = [s for s in registered_students if s.course_class == course_class]
                if filtered:
                    registered_students = filtered

            student_embeddings_cache = []
            for s in db.query(Student).all():
                embs = db.query(FaceEmbedding).filter(FaceEmbedding.student_id == s.id).all()
                for emb in embs:
                    vec = emb.get_vector()
                    if vec:
                        student_embeddings_cache.append({
                            'student': s,
                            'embedding': vec
                        })

            # Create new AttendanceSession record in DB
            date_str = datetime.date.today().strftime("%Y-%m-%d")
            session = AttendanceSession(
                session_title=f"{course_class} Attendance Session",
                course_class=course_class,
                date_str=date_str,
                status="Processing",
                video_name=os.path.basename(video_path),
                total_students=len(registered_students),
                present_count=0,
                absent_count=len(registered_students),
                unknown_count=0
            )
            db.add(session)
            db.commit()
            db.refresh(session)
            JOBS_STATUS[job_id]["session_id"] = session.id

            # Pre-populate AttendanceRecord entries as "Absent"
            records_map = {}
            for st in registered_students:
                rec = AttendanceRecord(
                    session_id=session.id,
                    student_id=st.id,
                    status="Absent",
                    confidence=0.0,
                    confirmed_frames=0
                )
                db.add(rec)
                db.commit()
                db.refresh(rec)
                records_map[st.id] = rec

            # Open video capture
            cap = cv2.VideoCapture(video_path)
            if not cap.isOpened():
                JOBS_STATUS[job_id]["status"] = "FAILED"
                JOBS_STATUS[job_id]["message"] = f"Failed to open video file: {video_path}"
                return

            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
            sample_stride = max(1, int(fps / settings.PROCESS_FPS))

            tracker = FaceTracker(max_age=30, iou_threshold=0.3)
            
            track_hits_counter: Dict[int, int] = {}
            track_matched_student: Dict[int, Student] = {}
            track_matched_confidence: Dict[int, float] = {}
            track_timestamps: Dict[int, Dict[str, str]] = {}
            unknown_tracks_saved = set()

            faces_detected_count = 0
            frame_idx = 0

            while cap.isOpened():
                ret, frame = cap.read()
                if not ret:
                    break

                frame_idx += 1
                if frame_idx % sample_stride != 0:
                    continue

                timestamp_sec = round(frame_idx / fps, 2)
                ts_formatted = time.strftime('%H:%M:%S', time.gmtime(timestamp_sec))

                # Update progress
                if total_frames > 0:
                    prog = 20.0 + (frame_idx / total_frames) * 70.0
                    JOBS_STATUS[job_id]["progress_percent"] = min(90.0, round(prog, 1))

                # Face Detection
                detections = face_detector.detect_faces(frame)
                faces_detected_count += len(detections)

                # Face Tracking
                tracked_detections = tracker.update(detections)

                for det in tracked_detections:
                    t_id = det['track_id']
                    crop = det['crop']

                    if t_id not in track_timestamps:
                        track_timestamps[t_id] = {'first': ts_formatted, 'last': ts_formatted}
                    else:
                        track_timestamps[t_id]['last'] = ts_formatted

                    # Extract ArcFace embedding vector
                    query_vec = arcface_recognizer.extract_embedding(crop)

                    # Cosine similarity matching against registered database
                    matched_student, sim = arcface_recognizer.match_against_db(
                        query_vec, student_embeddings_cache, threshold=threshold
                    )

                    if matched_student:
                        track_hits_counter[t_id] = track_hits_counter.get(t_id, 0) + 1
                        prev_best = track_matched_confidence.get(t_id, 0.0)
                        if sim > prev_best:
                            track_matched_confidence[t_id] = sim
                            track_matched_student[t_id] = matched_student

                        # Save face crop image
                        crop_filename = f"crop_sess{session.id}_tr{t_id}_fr{frame_idx}.jpg"
                        crop_path = os.path.join(settings.CROPS_DIR, crop_filename)
                        cv2.imwrite(crop_path, crop)
                        crop_url = f"/static/crops/{crop_filename}"

                        rec_event = RecognitionEvent(
                            session_id=session.id,
                            student_id=matched_student.id,
                            track_id=t_id,
                            timestamp_sec=timestamp_sec,
                            confidence=round(sim, 3),
                            face_crop_url=crop_url,
                            frame_index=frame_idx
                        )
                        db.add(rec_event)

                        # Check multi-frame confirmation threshold
                        hits = track_hits_counter[t_id]
                        if hits >= min_frames:
                            s_id = matched_student.id
                            if s_id in records_map:
                                ar = records_map[s_id]
                                if ar.status != "Present":
                                    ar.status = "Present"
                                    ar.confidence = round(track_matched_confidence[t_id], 3)
                                    ar.first_seen_ts = track_timestamps[t_id]['first']
                                    ar.last_seen_ts = track_timestamps[t_id]['last']
                                    ar.confirmed_frames = hits
                                    db.commit()

                    else:
                        # Unknown face track handling
                        if t_id not in unknown_tracks_saved:
                            unknown_tracks_saved.add(t_id)
                            crop_filename = f"unknown_sess{session.id}_tr{t_id}.jpg"
                            crop_path = os.path.join(settings.CROPS_DIR, crop_filename)
                            cv2.imwrite(crop_path, crop)
                            crop_url = f"/static/crops/{crop_filename}"

                            unk = UnknownFace(
                                session_id=session.id,
                                track_id=t_id,
                                timestamp_sec=timestamp_sec,
                                best_match_similarity=round(sim, 3),
                                face_crop_url=crop_url
                            )
                            db.add(unk)

            cap.release()

            # Finalize session totals
            present_cnt = db.query(AttendanceRecord).filter(
                AttendanceRecord.session_id == session.id,
                AttendanceRecord.status == "Present"
            ).count()

            absent_cnt = db.query(AttendanceRecord).filter(
                AttendanceRecord.session_id == session.id,
                AttendanceRecord.status == "Absent"
            ).count()

            unknown_cnt = db.query(UnknownFace).filter(
                UnknownFace.session_id == session.id
            ).count()

            session.status = "Finalized"
            session.present_count = present_cnt
            session.absent_count = absent_cnt
            session.unknown_count = unknown_cnt
            db.commit()

            # Add system audit log
            audit = AuditLog(
                user_id="system",
                action="VIDEO_ATTENDANCE_PROCESSED",
                details=f"Session #{session.id} ({course_class}): {present_cnt} Present, {absent_cnt} Absent, {unknown_cnt} Unknown"
            )
            db.add(audit)
            db.commit()

            JOBS_STATUS[job_id]["status"] = "COMPLETED"
            JOBS_STATUS[job_id]["progress_percent"] = 100.0
            JOBS_STATUS[job_id]["message"] = "Attendance processing completed successfully!"
            JOBS_STATUS[job_id]["faces_detected"] = faces_detected_count
            JOBS_STATUS[job_id]["students_recognized"] = present_cnt
            JOBS_STATUS[job_id]["unknown_faces"] = unknown_cnt

        except Exception as e:
            JOBS_STATUS[job_id]["status"] = "FAILED"
            JOBS_STATUS[job_id]["message"] = f"Error during video processing: {str(e)}"
            print(f"[VideoProcessor Error]: {e}")
        finally:
            db.close()
