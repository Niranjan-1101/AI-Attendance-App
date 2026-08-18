import numpy as np
import pytest
from app.services.face_recognition import arcface_recognizer
from app.services.face_detection import face_detector
from app.services.tracker import FaceTracker

def test_arcface_vector_extraction():
    # Create test dummy image (112x112x3)
    dummy_crop = np.full((112, 112, 3), 120, dtype=np.uint8)
    vec = arcface_recognizer.extract_embedding(dummy_crop)
    
    assert vec is not None
    assert len(vec) == 512
    assert isinstance(vec, np.ndarray)

def test_cosine_similarity():
    v1 = np.ones((512,), dtype=np.float32) / np.sqrt(512)
    v2 = np.ones((512,), dtype=np.float32) / np.sqrt(512)
    
    sim_identical = arcface_recognizer.compute_cosine_similarity(v1, v2)
    assert abs(sim_identical - 1.0) < 1e-4

    v3 = -v1
    sim_opposite = arcface_recognizer.compute_cosine_similarity(v1, v3)
    assert abs(sim_opposite - (-1.0)) < 1e-4

def test_face_tracker():
    tracker = FaceTracker(max_age=10, iou_threshold=0.3)
    
    crop = np.zeros((50, 50, 3), dtype=np.uint8)
    det1 = [{'bbox': [10, 10, 50, 50], 'crop': crop, 'confidence': 0.9}]
    res1 = tracker.update(det1)
    
    assert len(res1) == 1
    assert 'track_id' in res1[0]
    track_id_1 = res1[0]['track_id']

    # Frame 2: slightly moved box -> should maintain same track ID
    det2 = [{'bbox': [12, 12, 50, 50], 'crop': crop, 'confidence': 0.9}]
    res2 = tracker.update(det2)
    assert len(res2) == 1
    assert res2[0]['track_id'] == track_id_1
