import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Header } from '../../components/Header';
import { api } from '../../api/client';
import { useAttendance } from '../../store/AttendanceContext';

export const RegisterStudentScreen = ({ navigation }: any) => {
  const [studentCode, setStudentCode] = useState('');
  const [name, setName] = useState('');
  const [courseClass, setCourseClass] = useState('CSE-A');
  const [email, setEmail] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { refreshStudents } = useAttendance();

  const handleTakeCameraPhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Denied', 'Camera permission is required to capture student photo.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSelectGalleryPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Denied', 'Gallery permission is required to select student photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!studentCode.trim() || !name.trim() || !courseClass.trim()) {
      Alert.alert('Missing Fields', 'Student ID, Name, and Class are required.');
      return;
    }

    if (!photoUri) {
      Alert.alert('Missing Photo', 'Please take or select a student photo for face recognition embedding.');
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('student_code', studentCode.trim());
      formData.append('name', name.trim());
      formData.append('course_class', courseClass.trim());
      if (email.trim()) formData.append('email', email.trim());

      const filename = photoUri.split('/').pop() || 'photo.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      // @ts-ignore
      formData.append('photo', { uri: photoUri, name: filename, type });

      const newStudent = await api.registerStudent(formData);
      await refreshStudents();

      Alert.alert(
        'Success! ArcFace Vector Stored',
        `Registered student ${newStudent.name} (ID: ${newStudent.student_code}) with 512D ArcFace embedding.`,
        [{ text: 'OK', onPress: () => navigation.navigate('Students') }]
      );
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Failed to register student.';
      Alert.alert('Registration Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header title="Register Student" showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.sectionHeader}>Student Details</Text>

        <Text style={styles.label}>Student ID / Roll No *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 109"
          placeholderTextColor="#64748B"
          value={studentCode}
          onChangeText={setStudentCode}
        />

        <Text style={styles.label}>Student Full Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Vikram Sharma"
          placeholderTextColor="#64748B"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Class / Course / Section *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. CSE-A"
          placeholderTextColor="#64748B"
          value={courseClass}
          onChangeText={setCourseClass}
        />

        <Text style={styles.label}>Optional Email Address</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. vikram@school.edu"
          placeholderTextColor="#64748B"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
        />

        <Text style={styles.sectionHeader}>Student Reference Photo *</Text>
        <Text style={styles.photoTip}>
          Must contain exactly ONE clear face looking directly at the camera.
        </Text>

        <View style={styles.photoPickerContainer}>
          {photoUri ? (
            <View style={styles.previewBox}>
              <Image source={{ uri: photoUri }} style={styles.previewImage} />
              <TouchableOpacity style={styles.removePhotoBadge} onPress={() => setPhotoUri(null)}>
                <Text style={styles.removeText}>✕ Remove</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.placeholderBox}>
              <Text style={styles.placeholderIcon}>👤</Text>
              <Text style={styles.placeholderText}>No photo selected</Text>
            </View>
          )}

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.pickerBtn} onPress={handleTakeCameraPhoto}>
              <Text style={styles.pickerBtnText}>📷 Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.pickerBtn, { backgroundColor: '#0284C7' }]} onPress={handleSelectGalleryPhoto}>
              <Text style={styles.pickerBtnText}>🖼️ Gallery</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.disabledBtn]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitBtnText}>Verify Face & Save Student</Text>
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
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#38BDF8',
    marginBottom: 12,
    marginTop: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CBD5E1',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    padding: 12,
    color: '#F8FAFC',
    fontSize: 14,
    marginBottom: 14,
  },
  photoTip: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 12,
  },
  photoPickerContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  previewBox: {
    position: 'relative',
    marginBottom: 12,
  },
  previewImage: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 3,
    borderColor: '#38BDF8',
  },
  removePhotoBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  removeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  placeholderBox: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#334155',
    borderStyle: 'dashed',
    marginBottom: 12,
  },
  placeholderIcon: {
    fontSize: 40,
  },
  placeholderText: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 4,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pickerBtn: {
    backgroundColor: '#334155',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  pickerBtnText: {
    color: '#F8FAFC',
    fontWeight: '600',
    fontSize: 13,
  },
  submitBtn: {
    backgroundColor: '#10B981',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
