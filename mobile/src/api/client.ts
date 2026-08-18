import axios from 'axios';
import { Student, AttendanceSession, ProcessingJobProgress } from '../types';

let currentBaseUrl = 'http://10.0.2.2:8000';

export const setApiBaseUrl = (url: string) => {
  currentBaseUrl = url.replace(/\/+$/, '');
};

const getClient = () => {
  return axios.create({
    baseURL: `${currentBaseUrl}/api`,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

export const api = {
  // Auth
  login: async (email: string, pass: string) => {
    const res = await getClient().post('/auth/login', { email, password: pass });
    return res.data;
  },

  // Students
  getStudents: async (courseClass?: string, search?: string): Promise<Student[]> => {
    const params: any = {};
    if (courseClass && courseClass !== 'ALL') params.course_class = courseClass;
    if (search) params.search = search;
    const res = await getClient().get('/students', { params });
    return res.data;
  },

  registerStudent: async (formData: FormData): Promise<Student> => {
    const res = await axios.post(`${currentBaseUrl}/api/students`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  updateStudent: async (id: number, data: Partial<Student>): Promise<Student> => {
    const res = await getClient().put(`/students/${id}`, data);
    return res.data;
  },

  deleteStudent: async (id: number) => {
    const res = await getClient().delete(`/students/${id}`);
    return res.data;
  },

  replaceStudentPhoto: async (id: number, photoUri: string): Promise<Student> => {
    const formData = new FormData();
    const filename = photoUri.split('/').pop() || 'photo.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';

    // @ts-ignore
    formData.append('photo', { uri: photoUri, name: filename, type });

    const res = await axios.post(`${currentBaseUrl}/api/students/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  // Attendance Video Upload & Jobs
  uploadAttendanceVideo: async (
    videoUri: string,
    courseClass: string,
    onProgress?: (pct: number) => void
  ): Promise<ProcessingJobProgress> => {
    const formData = new FormData();
    const filename = videoUri.split('/').pop() || 'attendance_video.mp4';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `video/${match[1]}` : 'video/mp4';

    // @ts-ignore
    formData.append('video', { uri: videoUri, name: filename, type });
    formData.append('course_class', courseClass);

    const res = await axios.post(`${currentBaseUrl}/api/attendance/video`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (evt.total && onProgress) {
          const pct = Math.round((evt.loaded * 100) / evt.total);
          onProgress(pct);
        }
      },
    });
    return res.data;
  },

  getJobProgress: async (jobId: string): Promise<ProcessingJobProgress> => {
    const res = await getClient().get(`/attendance/jobs/${jobId}`);
    return res.data;
  },

  getSessions: async (courseClass?: string): Promise<AttendanceSession[]> => {
    const params: any = {};
    if (courseClass && courseClass !== 'ALL') params.course_class = courseClass;
    const res = await getClient().get('/attendance/sessions', { params });
    return res.data;
  },

  getSessionDetails: async (sessionId: number): Promise<AttendanceSession> => {
    const res = await getClient().get(`/attendance/sessions/${sessionId}`);
    return res.data;
  },

  updateRecordStatus: async (recordId: number, status: string, reason?: string) => {
    const res = await getClient().put(`/attendance/records/${recordId}`, {
      status,
      override_reason: reason || 'Teacher manual edit',
    });
    return res.data;
  },

  // Reports
  getDailyReport: async (dateStr?: string, courseClass?: string) => {
    const params: any = {};
    if (dateStr) params.date_str = dateStr;
    if (courseClass) params.course_class = courseClass;
    const res = await getClient().get('/reports/daily', { params });
    return res.data;
  },

  getExportPdfUrl: (sessionId: number) => {
    return `${currentBaseUrl}/api/reports/export/pdf?session_id=${sessionId}`;
  },

  getExportCsvUrl: (sessionId?: number) => {
    return `${currentBaseUrl}/api/reports/export/csv${sessionId ? `?session_id=${sessionId}` : ''}`;
  },

  // Settings
  getBackendSettings: async () => {
    const res = await getClient().get('/settings');
    return res.data;
  },

  updateBackendSettings: async (settings: { recognition_threshold: number; min_confirmation_frames: number; process_fps: number }) => {
    const res = await getClient().put('/settings', settings);
    return res.data;
  }
};
