import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Header } from '../../components/Header';
import { AttendanceSession } from '../../types';
import { api } from '../../api/client';

export const AttendanceHistoryScreen = ({ navigation }: any) => {
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedClass, setSelectedClass] = useState('ALL');

  const loadSessions = async () => {
    try {
      setLoading(true);
      const data = await api.getSessions(selectedClass);
      setSessions(data);
    } catch (e: any) {
      console.log('Failed loading sessions history:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, [selectedClass]);

  return (
    <View style={styles.container}>
      <Header title="Attendance History" showBack onBack={() => navigation.goBack()} />

      <View style={styles.filterSection}>
        <Text style={styles.filterLabel}>Filter Class:</Text>
        <View style={styles.chipsRow}>
          {['ALL', 'CSE-A', 'CSE-B', 'ECE-A'].map((cls) => (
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
        </View>
      </View>

      <FlatList
        data={sessions}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadSessions} tintColor="#38BDF8" />}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.historyCard}
            onPress={() => navigation.navigate('AttendanceResult', { sessionId: item.id })}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.dateText}>{item.date_str}</Text>
              <Text style={styles.statusBadge}>{item.status}</Text>
            </View>

            <View style={styles.cardBody}>
              <Text style={styles.classTitle}>Class: {item.course_class}</Text>
              <Text style={styles.presentVal}>
                Present: <Text style={styles.highlight}>{item.present_count}/{item.total_students}</Text>
              </Text>
            </View>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No attendance sessions recorded yet.</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  filterSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  filterLabel: {
    color: '#94A3B8',
    fontSize: 12,
    marginBottom: 6,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#1E293B',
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
  historyCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dateText: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 16,
  },
  statusBadge: {
    color: '#10B981',
    fontWeight: '700',
    fontSize: 11,
    backgroundColor: '#064E3B',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  cardBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  classTitle: {
    color: '#38BDF8',
    fontSize: 14,
    fontWeight: '600',
  },
  presentVal: {
    color: '#94A3B8',
    fontSize: 13,
  },
  highlight: {
    color: '#F8FAFC',
    fontWeight: '700',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 14,
  },
});
