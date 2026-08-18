import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Student } from '../types';

interface StudentCardProps {
  student: Student;
  onEdit?: (student: Student) => void;
  onDelete?: (student: Student) => void;
  onReplacePhoto?: (student: Student) => void;
  baseUrl: string;
}

export const StudentCard: React.FC<StudentCardProps> = ({
  student,
  onEdit,
  onDelete,
  onReplacePhoto,
  baseUrl,
}) => {
  const imageSource = student.photo_url
    ? { uri: `${baseUrl}${student.photo_url}` }
    : null;

  return (
    <View style={styles.card}>
      <View style={styles.photoContainer}>
        {imageSource ? (
          <Image source={imageSource} style={styles.photo} />
        ) : (
          <View style={styles.placeholderPhoto}>
            <Text style={styles.initials}>
              {student.name.slice(0, 2).toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.infoContainer}>
        <View style={styles.topRow}>
          <Text style={styles.codeBadge}>ID: {student.student_code}</Text>
          <Text style={styles.classBadge}>{student.course_class}</Text>
        </View>
        <Text style={styles.name}>{student.name}</Text>
        {student.email ? (
          <Text style={styles.email}>{student.email}</Text>
        ) : null}
      </View>

      <View style={styles.actionRow}>
        {onReplacePhoto && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#0284C7' }]}
            onPress={() => onReplacePhoto(student)}
          >
            <Text style={styles.btnText}>📷 Photo</Text>
          </TouchableOpacity>
        )}
        {onEdit && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#334155' }]}
            onPress={() => onEdit(student)}
          >
            <Text style={styles.btnText}>✏️ Edit</Text>
          </TouchableOpacity>
        )}
        {onDelete && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#7F1D1D' }]}
            onPress={() => onDelete(student)}
          >
            <Text style={styles.btnText}>🗑️</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  photoContainer: {
    marginRight: 14,
  },
  photo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#38BDF8',
  },
  placeholderPhoto: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#64748B',
  },
  initials: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 18,
  },
  infoContainer: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  codeBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#38BDF8',
    backgroundColor: '#0369A1',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 6,
  },
  classBadge: {
    fontSize: 10,
    fontWeight: '600',
    color: '#CBD5E1',
    backgroundColor: '#334155',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  email: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 6,
  },
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  btnText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '600',
  },
});
