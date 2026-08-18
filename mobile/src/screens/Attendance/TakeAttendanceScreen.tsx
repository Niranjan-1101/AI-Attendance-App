import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Header } from '../../components/Header';
import { ProgressBar } from '../../components/ProgressBar';
import { api } from '../../api/client';
import { useAttendance } from '../../store/AttendanceContext';
import { ProcessingJobProgress } from '../../types';

export const TakeAttendanceScreen = ({ navigation }: any) => {
  const [selectedVideoUri, setSelectedVideoUri] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string>('attendance_2026_08_12.mp4');
  const [duration, setDuration] = useState<string>('00:03:42');
  const [courseClass, setCourseClass] = useState<string>('CSE-A');

  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [jobProgress, setJobProgress] = useState<ProcessingJobProgress | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const { setActiveJob, setActiveSession } = useAttendance();

  const handleRecordVideo = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Denied', 'Camera permission required.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setSelectedVideoUri(asset.uri);
      setVideoName(asset.uri.split('/').pop() || 'camera_attendance.mp4');
      if (asset.duration) {
        const secs = Math.round(asset.duration / 1000);
        const mins = Math.floor(secs / 60);
        const remSecs = secs % 60;
        setDuration(`00:${mins.toString().padStart(2, '0')}:${remSecs.toString().padStart(2, '0')}`);
      }
    }
  };

  const handleSelectVideo = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Denied', 'Gallery permission required.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setSelectedVideoUri(asset.uri);
      setVideoName(asset.uri.split('/').pop() || 'gallery_attendance.mp4');
      if (asset.duration) {
        const secs = Math.round(asset.duration / 1000);
        const mins = Math.floor(secs / 60);
        const remSecs = secs % 60;
        setDuration(`00:${mins.toString().padStart(2, '0')}:${remSecs.toString().padStart(2, '0')}`);
      }
    }
  };

  const handleProcessAttendance = async () => {
    // If no real video chosen, use sample demo video mode
    const targetUri = selectedVideoUri || 'sample_attendance_demo.mp4';

    try {
      setIsProcessing(true);
      setUploadProgress(0);

      // Simulate upload step or real video stream
      const initialJob = await api.uploadAttendanceVideo(
        targetUri,
        courseClass,
        (pct) => setUploadProgress(pct)
      );

      setJobProgress(initialJob);
      setActiveJob(initialJob);

      // Poll background job status
      const jobId = initialJob.job_id;
      const interval = setInterval(async () => {
        try {
          const statusUpdate = await api.getJobProgress(jobId);
          setJobProgress(statusUpdate);
          setActiveJob(statusUpdate);

          if (statusUpdate.status === 'COMPLETED') {
            clearInterval(interval);
            setIsProcessing(false);

            if (statusUpdate.session_id) {
              const sessionDetails = await api.getSessionDetails(statusUpdate.session_id);
              setActiveSession(sessionDetails);
              navigation.navigate('AttendanceResult', { sessionId: statusUpdate.session_id });
            }
          } else if (statusUpdate.status === 'FAILED') {
            clearInterval(interval);
            setIsProcessing(false);
            Alert.alert('Processing Error', statusUpdate.message);
          }
        } catch (e) {
          console.log('Job polling error:', e);
        }
      }, 1000);
    } catch (err: any) {
      setIsProcessing(false);
      Alert.alert('Upload Error', err.response?.data?.detail || err.message || 'Failed to start video processing.');
    }
  };

  return (
    <View style={styles.container}>
      <Header title="Take Attendance" showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.sectionTitle}>Select Attendance Source</Text>

        <View style={styles.optionRow}>
          <TouchableOpacity style={[styles.optionCard, { backgroundColor: '#4F46E5' }]} onPress={handleRecordVideo}>
            <Text style={styles.optionIcon}>📹</Text>
            <Text style={styles.optionTitle}>Option A</Text>
            <Text style={styles.optionSub}>Record Video with Camera</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.optionCard, { backgroundColor: '#0284C7' }]} onPress={handleSelectVideo}>
            <Text style={styles.optionIcon}>📁</Text>
            <Text style={styles.optionTitle}>Option B</Text>
            <Text style={styles.optionSub}>Select Existing Video File</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Video Details & Configuration</Text>

        <View style={styles.detailsCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Selected video:</Text>
            <Text style={styles.infoValue} numberOfLines={1}>{videoName}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Duration:</Text>
            <Text style={styles.infoValue}>{duration}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Class / Course:</Text>
            <Text style={styles.infoValue}>{courseClass}</Text>
          </View>
        </View>

        {isProcessing && (
          <View style={styles.statusBox}>
            <Text style={styles.statusHeader}>Live Video Processing Status</Text>

            <ProgressBar
              progress={uploadProgress}
              label="Uploading video..."
              color="#38BDF8"
            />

            <ProgressBar
              progress={jobProgress?.progress_percent || 0}
              label="Processing video & ArcFace recognition..."
              sublabel={jobProgress?.message}
              color="#10B981"
            />

            <View style={styles.liveMetricsRow}>
              <View style={styles.metricPill}>
                <Text style={styles.pillLabel}>Faces detected</Text>
                <Text style={styles.pillVal}>{jobProgress?.faces_detected || 0}</Text>
              </View>
              <View style={styles.metricPill}>
                <Text style={styles.pillLabel}>Students recognized</Text>
                <Text style={[styles.pillVal, { color: '#10B981' }]}>{jobProgress?.students_recognized || 0}</Text>
              </View>
              <View style={styles.metricPill}>
                <Text style={styles.pillLabel}>Unknown faces</Text>
                <Text style={[styles.pillVal, { color: '#EF4444' }]}>{jobProgress?.unknown_faces || 0}</Text>
              </View>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[styles.processBtn, isProcessing && styles.disabledBtn]}
          onPress={handleProcessAttendance}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <View style={styles.btnRow}>
              <ActivityIndicator color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.processBtnText}>Processing Video...</Text>
            </View>
          ) : (
            <Text style={styles.processBtnText}>[ Process Attendance ]</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollContent: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 12,
    marginTop: 6,
  },
  optionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  optionCard: {
    flex: 1,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  optionIcon: {
    fontSize: 32,
    marginBottom: 6,
  },
  optionTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  optionSub: {
    color: '#CBD5E1',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
  detailsCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoLabel: {
    color: '#94A3B8',
    fontSize: 13,
  },
  infoValue: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 13,
  },
  statusBox: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#0284C7',
    marginBottom: 20,
  },
  statusHeader: {
    color: '#38BDF8',
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 10,
  },
  liveMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  metricPill: {
    alignItems: 'center',
  },
  pillLabel: {
    color: '#94A3B8',
    fontSize: 10,
  },
  pillVal: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  processBtn: {
    backgroundColor: '#10B981',
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  processBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
});
