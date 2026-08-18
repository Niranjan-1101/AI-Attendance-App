import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Header } from '../../components/Header';
import { ManualReviewModal } from '../../components/ManualReviewModal';
import { useAttendance } from '../../store/AttendanceContext';
import { AttendanceRecord, AttendanceSession } from '../../types';
import { api } from '../../api/client';

export const AttendanceResultScreen = ({ route, navigation }: any) => {
  const sessionId = route.params?.sessionId || 1;
  const { activeSession, setActiveSession } = useAttendance();
  const [session, setSession] = useState<AttendanceSession | null>(activeSession);
  const [loading, setLoading] = useState(false);
  const [reviewRecord, setReviewRecord] = useState<AttendanceRecord | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const loadSession = async () => {
    try {
      setLoading(true);
      const data = await api.getSessionDetails(sessionId);
      setSession(data);
      setActiveSession(data);
    } catch (e: any) {
      console.log('Failed loading session:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, [sessionId]);

  const handleOpenReview = (record: AttendanceRecord) => {
    setReviewRecord(record);
    setModalVisible(true);
  };

  const handleSaveReview = async (recordId: number, newStatus: 'Present' | 'Absent', reason: string) => {
    try {
      setLoading(true);
      await api.updateRecordStatus(recordId, newStatus, reason);
      await loadSession();
      Alert.alert('Audit Updated', `Updated student attendance to ${newStatus} with audit log entry.`);
    } catch (e: any) {
      Alert.alert('Update Error', e.message || 'Failed to update attendance record.');
    } finally {
      setLoading(false);
    }
  };

  const presentRecords = session?.records?.filter((r) => r.status === 'Present') || [];
  const absentRecords = session?.records?.filter((r) => r.status === 'Absent') || [];

  return (
    <View style={styles.container}>
      <Header
        title="Attendance Result"
        showBack
        onBack={() => navigation.navigate('Dashboard')}
        rightAction={
          <TouchableOpacity
            style={styles.exportHeaderBtn}
            onPress={() => navigation.navigate('Reports', { sessionId })}
          >
            <Text style={styles.exportHeaderBtnText}>Export</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Tally Card */}
        <View style={styles.tallyCard}>
          <Text style={styles.tallyTitle}>Attendance Summary</Text>
          <View style={styles.tallyRow}>
            <View style={styles.tallyItem}>
              <Text style={[styles.tallyVal, { color: '#10B981' }]}>
                {session?.present_count || presentRecords.length}
              </Text>
              <Text style={styles.tallyLabel}>Present</Text>
            </View>

            <View style={styles.tallyDivider} />

            <View style={styles.tallyItem}>
              <Text style={[styles.tallyVal, { color: '#EF4444' }]}>
                {session?.absent_count || absentRecords.length}
              </Text>
              <Text style={styles.tallyLabel}>Absent</Text>
            </View>

            <View style={styles.tallyDivider} />

            <View style={styles.tallyItem}>
              <Text style={[styles.tallyVal, { color: '#F59E0B' }]}>
                {session?.unknown_count || 0}
              </Text>
              <Text style={styles.tallyLabel}>Unknown faces</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionHeader}>Recognized Students ({presentRecords.length})</Text>

        {presentRecords.map((r) => (
          <TouchableOpacity
            key={r.id}
            style={[styles.recordRow, styles.presentRow]}
            onPress={() => handleOpenReview(r)}
          >
            <Text style={styles.presentIcon}>✓</Text>

            <View style={styles.infoCol}>
              <View style={styles.nameRow}>
                <Text style={styles.studentName}>{r.student_name}</Text>
                <Text style={styles.codeBadge}>ID: {r.student_code}</Text>
              </View>
              <Text style={styles.subText}>
                First: {r.first_seen_ts || 'N/A'} | Last: {r.last_seen_ts || 'N/A'}
              </Text>
              <Text style={styles.metaText}>
                Confidence: {Math.round(r.confidence * 100)}% | Confirmed: {r.confirmed_frames} frames
              </Text>
            </View>

            <Text style={styles.statusBadgePresent}>Present</Text>
          </TouchableOpacity>
        ))}

        <Text style={styles.sectionHeader}>Absent Students ({absentRecords.length})</Text>

        {absentRecords.map((r) => (
          <TouchableOpacity
            key={r.id}
            style={[styles.recordRow, styles.absentRow]}
            onPress={() => handleOpenReview(r)}
          >
            <Text style={styles.absentIcon}>✗</Text>

            <View style={styles.infoCol}>
              <View style={styles.nameRow}>
                <Text style={styles.studentName}>{r.student_name}</Text>
                <Text style={styles.codeBadge}>ID: {r.student_code}</Text>
              </View>
              <Text style={styles.subText}>Not detected in video stream</Text>
            </View>

            <Text style={styles.statusBadgeAbsent}>Absent</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Manual Review Modal */}
      <ManualReviewModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        record={reviewRecord}
        onSave={handleSaveReview}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  exportHeaderBtn: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  exportHeaderBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  scrollContent: {
    padding: 16,
  },
  tallyCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  tallyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 12,
  },
  tallyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tallyItem: {
    alignItems: 'center',
  },
  tallyVal: {
    fontSize: 28,
    fontWeight: '800',
  },
  tallyLabel: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '600',
  },
  tallyDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#334155',
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 12,
    marginTop: 8,
  },
  recordRow: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  presentRow: {
    borderColor: '#065F46',
  },
  absentRow: {
    borderColor: '#7F1D1D',
  },
  presentIcon: {
    color: '#10B981',
    fontSize: 20,
    fontWeight: 'bold',
    marginRight: 12,
  },
  absentIcon: {
    color: '#EF4444',
    fontSize: 20,
    fontWeight: 'bold',
    marginRight: 12,
  },
  infoCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  studentName: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 15,
  },
  codeBadge: {
    color: '#38BDF8',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: '#0369A1',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  subText: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  metaText: {
    color: '#64748B',
    fontSize: 10,
    marginTop: 2,
  },
  statusBadgePresent: {
    color: '#10B981',
    fontWeight: '700',
    fontSize: 12,
    backgroundColor: '#064E3B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeAbsent: {
    color: '#EF4444',
    fontWeight: '700',
    fontSize: 12,
    backgroundColor: '#7F1D1D',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
});
