import React, { createContext, useContext, useState, useEffect } from 'react';
import { Student, AttendanceSession, ProcessingJobProgress, SystemSettings } from '../types';
import { DEFAULT_SETTINGS } from '../utils/config';
import { api, setApiBaseUrl } from '../api/client';

interface AttendanceContextType {
  settings: SystemSettings;
  updateSettings: (newSettings: Partial<SystemSettings>) => void;
  students: Student[];
  refreshStudents: () => Promise<void>;
  activeSession: AttendanceSession | null;
  setActiveSession: (session: AttendanceSession | null) => void;
  activeJob: ProcessingJobProgress | null;
  setActiveJob: (job: ProcessingJobProgress | null) => void;
  loading: boolean;
  error: string | null;
  setError: (err: string | null) => void;
}

const AttendanceContext = createContext<AttendanceContextType | undefined>(undefined);

export const AttendanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettingsState] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [students, setStudents] = useState<Student[]>([]);
  const [activeSession, setActiveSession] = useState<AttendanceSession | null>(null);
  const [activeJob, setActiveJob] = useState<ProcessingJobProgress | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setApiBaseUrl(settings.apiBaseUrl);
    refreshStudents();
  }, [settings.apiBaseUrl]);

  const updateSettings = (newSettings: Partial<SystemSettings>) => {
    setSettingsState((prev) => {
      const updated = { ...prev, ...newSettings };
      if (newSettings.apiBaseUrl) {
        setApiBaseUrl(newSettings.apiBaseUrl);
      }
      return updated;
    });
  };

  const refreshStudents = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getStudents();
      setStudents(data);
    } catch (err: any) {
      console.log('Failed fetching students:', err.message);
      setError('Could not connect to backend server. Please verify API Base URL in Settings.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AttendanceContext.Provider
      value={{
        settings,
        updateSettings,
        students,
        refreshStudents,
        activeSession,
        setActiveSession,
        activeJob,
        setActiveJob,
        loading,
        error,
        setError,
      }}
    >
      {children}
    </AttendanceContext.Provider>
  );
};

export const useAttendance = () => {
  const context = useContext(AttendanceContext);
  if (!context) {
    throw new Error('useAttendance must be used within AttendanceProvider');
  }
  return context;
};
