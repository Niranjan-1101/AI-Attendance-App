export interface Student {
  id: number;
  student_code: string;
  name: string;
  course_class: string;
  email?: string;
  photo_url?: string;
  created_at?: string;
}

export interface AttendanceRecord {
  id: number;
  session_id: number;
  student_id: number;
  student_code: string;
  student_name: string;
  student_photo?: string;
  course_class: string;
  status: 'Present' | 'Absent' | 'Late';
  confidence: number;
  first_seen_ts?: string;
  last_seen_ts?: string;
  confirmed_frames: number;
  is_manual_override: boolean;
}

export interface AttendanceSession {
  id: number;
  session_title: string;
  course_class: string;
  date_str: string;
  status: string;
  video_name?: string;
  total_students: number;
  present_count: number;
  absent_count: number;
  unknown_count: number;
  created_at: string;
  records?: AttendanceRecord[];
}

export interface ProcessingJobProgress {
  job_id: string;
  status: 'QUEUED' | 'UPLOADING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  progress_percent: number;
  message: string;
  faces_detected: number;
  students_recognized: number;
  unknown_faces: number;
  session_id?: number;
}

export interface SystemSettings {
  apiBaseUrl: string;
  recognitionThreshold: number;
  minConfirmationFrames: number;
  processFps: number;
}
