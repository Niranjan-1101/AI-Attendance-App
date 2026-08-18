import numpy as np
from typing import List, Dict, Any

def iou_batch(bb_test: np.ndarray, bb_gt: np.ndarray) -> np.ndarray:
    """
    Computes Intersection over Union (IoU) between two sets of bounding boxes.
    Boxes format: [x1, y1, x2, y2]
    """
    bb_gt = np.expand_dims(bb_gt, 0)
    bb_test = np.expand_dims(bb_test, 1)

    xx1 = np.maximum(bb_test[..., 0], bb_gt[..., 0])
    yy1 = np.maximum(bb_test[..., 1], bb_gt[..., 1])
    xx2 = np.minimum(bb_test[..., 2], bb_gt[..., 2])
    yy2 = np.minimum(bb_test[..., 3], bb_gt[..., 3])
    
    w = np.maximum(0., xx2 - xx1)
    h = np.maximum(0., yy2 - yy1)
    
    wh = w * h
    o = wh / ((bb_test[..., 2] - bb_test[..., 0]) * (bb_test[..., 3] - bb_test[..., 1])
              + (bb_gt[..., 2] - bb_gt[..., 0]) * (bb_gt[..., 3] - bb_gt[..., 1]) - wh)
    return o

class FaceTracker:
    def __init__(self, max_age: int = 30, min_hits: int = 1, iou_threshold: float = 0.3):
        self.max_age = max_age
        self.min_hits = min_hits
        self.iou_threshold = iou_threshold
        self.tracks = []
        self.count = 0

    def update(self, detections: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Update tracker state with new frame detections.
        Each detection dict has: 'bbox' [x, y, w, h], 'crop', 'confidence'
        Returns updated detections list augmented with 'track_id' and 'hits'.
        """
        if len(detections) == 0:
            for t in self.tracks:
                t['time_since_update'] += 1
            self.tracks = [t for t in self.tracks if t['time_since_update'] <= self.max_age]
            return []

        # Convert [x, y, w, h] to [x1, y1, x2, y2]
        det_boxes = []
        for d in detections:
            x, y, w, h = d['bbox']
            det_boxes.append([x, y, x + w, y + h])
        det_boxes = np.array(det_boxes)

        if len(self.tracks) == 0:
            for i, d in enumerate(detections):
                self.count += 1
                new_track = {
                    'id': self.count,
                    'bbox': det_boxes[i],
                    'hits': 1,
                    'age': 1,
                    'time_since_update': 0,
                    'crop': d['crop'],
                    'confirmed_student_id': None
                }
                self.tracks.append(new_track)
                d['track_id'] = new_track['id']
                d['hits'] = new_track['hits']
            return detections

        track_boxes = np.array([t['bbox'] for t in self.tracks])
        iou_matrix = iou_batch(det_boxes, track_boxes)

        matched_dets = set()
        matched_tracks = set()

        for d_idx in range(len(detections)):
            best_t_idx = -1
            best_iou = self.iou_threshold
            for t_idx in range(len(self.tracks)):
                if t_idx in matched_tracks:
                    continue
                if iou_matrix[d_idx, t_idx] > best_iou:
                    best_iou = iou_matrix[d_idx, t_idx]
                    best_t_idx = t_idx

            if best_t_idx >= 0:
                matched_dets.add(d_idx)
                matched_tracks.add(best_t_idx)
                
                track = self.tracks[best_t_idx]
                track['bbox'] = det_boxes[d_idx]
                track['hits'] += 1
                track['time_since_update'] = 0
                track['crop'] = detections[d_idx]['crop']

                detections[d_idx]['track_id'] = track['id']
                detections[d_idx]['hits'] = track['hits']

        # Unmatched detections -> spawn new tracks
        for d_idx in range(len(detections)):
            if d_idx not in matched_dets:
                self.count += 1
                new_track = {
                    'id': self.count,
                    'bbox': det_boxes[d_idx],
                    'hits': 1,
                    'age': 1,
                    'time_since_update': 0,
                    'crop': detections[d_idx]['crop'],
                    'confirmed_student_id': None
                }
                self.tracks.append(new_track)
                detections[d_idx]['track_id'] = new_track['id']
                detections[d_idx]['hits'] = new_track['hits']

        # Increment time_since_update for unmatched tracks
        for t_idx, track in enumerate(self.tracks):
            if t_idx not in matched_tracks:
                track['time_since_update'] += 1

        self.tracks = [t for t in self.tracks if t['time_since_update'] <= self.max_age]
        return detections
