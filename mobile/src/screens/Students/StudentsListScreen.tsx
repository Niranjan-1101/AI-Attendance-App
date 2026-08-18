import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Header } from '../../components/Header';
import { StudentCard } from '../../components/StudentCard';
import { Student } from '../../types';
import { useAttendance } from '../../store/AttendanceContext';
import { api } from '../../api/client';

export const StudentsListScreen = ({ navigation }: any) => {
  const { students, refreshStudents, settings } = useAttendance();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [loading, setLoading] = useState(false);

  // Edit Modal State
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editClass, setEditClass] = useState('');

  useEffect(() => {
    refreshStudents();
  }, []);

  const filteredStudents = students.filter((s) => {
    const matchesClass = selectedClass === 'ALL' || s.course_class === selectedClass;
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.student_code.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesClass && matchesSearch;
  });

  const handleEdit = (student: Student) => {
    setEditingStudent(student);
    setEditName(student.name);
    setEditCode(student.student_code);
    setEditClass(student.course_class);
    setEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editingStudent) return;
    try {
      setLoading(true);
      await api.updateStudent(editingStudent.id, {
        name: editName,
        student_code: editCode,
        course_class: editClass,
      });
      await refreshStudents();
      setEditModalVisible(false);
      Alert.alert('Success', 'Student details updated.');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to update student.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (student: Student) => {
    Alert.alert(
      'Delete Student',
      `Are you sure you want to delete ${student.name} (ID: ${student.student_code})? This will also remove their ArcFace face embedding.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await api.deleteStudent(student.id);
              await refreshStudents();
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Failed to delete student.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleReplacePhoto = async (student: Student) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Denied', 'Gallery access is needed.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      try {
        setLoading(true);
        await api.replaceStudentPhoto(student.id, result.assets[0].uri);
        await refreshStudents();
        Alert.alert('Success', `Re-extracted 512D ArcFace embedding for ${student.name}.`);
      } catch (e: any) {
        Alert.alert('Photo Upload Error', e.response?.data?.detail || 'Failed to extract face embedding.');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Student Roster"
        showBack
        onBack={() => navigation.goBack()}
        rightAction={
          <TouchableOpacity
            style={styles.addBtnHeader}
            onPress={() => navigation.navigate('RegisterStudent')}
          >
            <Text style={styles.addBtnText}>+ Add</Text>
          </TouchableOpacity>
        }
      />

      <View style={styles.filterSection}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or ID..."
          placeholderTextColor="#64748B"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.classChipsRow}>
          {['ALL', 'CSE-A', 'CSE-B', 'ECE-A', 'ME-A'].map((cls) => (
            <TouchableOpacity
              key={cls}
              style={[styles.chip, selectedClass === cls && styles.activeChip]}
              onPress={() => setSelectedClass(cls)}
            >
              <Text style={[styles.chipText, selectedClass === cls && styles.activeChipText]}>
                {cls}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredStudents}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <StudentCard
            student={item}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onReplacePhoto={handleReplacePhoto}
            baseUrl={settings.apiBaseUrl}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No registered students found.</Text>
          </View>
        }
      />

      {/* Edit Student Modal */}
      <Modal visible={editModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Student Details</Text>

            <Text style={styles.label}>Student ID</Text>
            <TextInput style={styles.modalInput} value={editCode} onChangeText={setEditCode} />

            <Text style={styles.label}>Full Name</Text>
            <TextInput style={styles.modalInput} value={editName} onChangeText={setEditName} />

            <Text style={styles.label}>Class / Section</Text>
            <TextInput style={styles.modalInput} value={editClass} onChangeText={setEditClass} />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditModalVisible(false)}>
                <Text style={styles.btnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveEdit}>
                <Text style={styles.saveText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  addBtnHeader: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  filterSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  searchInput: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    padding: 10,
    color: '#F8FAFC',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 10,
  },
  classChipsRow: {
    flexDirection: 'row',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#1E293B',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  activeChip: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  chipText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  activeChipText: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: 16,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 4,
  },
  modalInput: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 10,
    color: '#F8FAFC',
    fontSize: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 8,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#334155',
  },
  btnText: {
    color: '#CBD5E1',
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#0284C7',
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
