import React, { useState } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { AttendanceRecord } from '../types';

interface ManualReviewModalProps {
  visible: boolean;
  onClose: () => void;
  record: AttendanceRecord | null;
  onSave: (recordId: number, newStatus: 'Present' | 'Absent', reason: string) => void;
}

export const ManualReviewModal: React.FC<ManualReviewModalProps> = ({
  visible,
  onClose,
  record,
  onSave,
}) => {
  if (!record) return null;

  const [selectedStatus, setSelectedStatus] = useState<'Present' | 'Absent'>(
    record.status === 'Present' ? 'Present' : 'Absent'
  );
  const [reason, setReason] = useState<string>('');

  const handleConfirm = () => {
    onSave(record.id, selectedStatus, reason || 'Teacher manual override');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <Text style={styles.title}>Manual Attendance Review</Text>

          <ScrollView style={styles.scrollArea}>
            <View style={styles.studentInfoRow}>
              <Text style={styles.studentName}>{record.student_name}</Text>
              <Text style={styles.studentCode}>ID: {record.student_code}</Text>
            </View>

            <View style={styles.detailBox}>
              <Text style={styles.detailText}>Class: <Text style={styles.detailVal}>{record.course_class}</Text></Text>
              <Text style={styles.detailText}>Auto Confidence: <Text style={styles.detailVal}>{Math.round(record.confidence * 100)}%</Text></Text>
              <Text style={styles.detailText}>First Detected: <Text style={styles.detailVal}>{record.first_seen_ts || 'N/A'}</Text></Text>
              <Text style={styles.detailText}>Last Detected: <Text style={styles.detailVal}>{record.last_seen_ts || 'N/A'}</Text></Text>
              <Text style={styles.detailText}>Confirmed Frames: <Text style={styles.detailVal}>{record.confirmed_frames}</Text></Text>
            </View>

            <Text style={styles.sectionLabel}>Select Status Override:</Text>
            <View style={styles.statusRow}>
              <TouchableOpacity
                style={[
                  styles.statusOption,
                  selectedStatus === 'Present' && styles.statusOptionPresent,
                ]}
                onPress={() => setSelectedStatus('Present')}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    selectedStatus === 'Present' && styles.statusOptionTextActive,
                  ]}
                >
                  ✓ Present
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.statusOption,
                  selectedStatus === 'Absent' && styles.statusOptionAbsent,
                ]}
                onPress={() => setSelectedStatus('Absent')}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    selectedStatus === 'Absent' && styles.statusOptionTextActive,
                  ]}
                >
                  ✗ Absent
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>Reason for Override (Audit Log):</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Verified in person / Student arrived late"
              placeholderTextColor="#64748B"
              value={reason}
              onChangeText={setReason}
            />
          </ScrollView>

          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleConfirm}>
              <Text style={styles.saveBtnText}>Save & Audit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: '#334155',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 16,
  },
  scrollArea: {
    marginBottom: 16,
  },
  studentInfoRow: {
    marginBottom: 12,
  },
  studentName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#38BDF8',
  },
  studentCode: {
    fontSize: 12,
    color: '#94A3B8',
  },
  detailBox: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  detailText: {
    fontSize: 13,
    color: '#94A3B8',
    marginBottom: 4,
  },
  detailVal: {
    color: '#F8FAFC',
    fontWeight: '600',
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CBD5E1',
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statusOption: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  statusOptionPresent: {
    backgroundColor: '#065F46',
    borderColor: '#10B981',
  },
  statusOptionAbsent: {
    backgroundColor: '#991B1B',
    borderColor: '#EF4444',
  },
  statusOptionText: {
    color: '#94A3B8',
    fontWeight: '700',
    fontSize: 14,
  },
  statusOptionTextActive: {
    color: '#FFFFFF',
  },
  input: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    padding: 12,
    color: '#F8FAFC',
    fontSize: 14,
    marginBottom: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#334155',
  },
  cancelBtnText: {
    color: '#CBD5E1',
    fontWeight: '600',
  },
  saveBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#0284C7',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
