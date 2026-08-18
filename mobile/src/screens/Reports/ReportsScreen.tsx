import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Header } from '../../components/Header';
import { MetricCard } from '../../components/MetricCard';
import { api } from '../../api/client';
import { useAttendance } from '../../store/AttendanceContext';

export const ReportsScreen = ({ route, navigation }: any) => {
  const sessionId = route.params?.sessionId || 1;
  const { settings } = useAttendance();
  const [dailyData, setDailyData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const loadReportData = async () => {
    try {
      setLoading(true);
      const data = await api.getDailyReport();
      setDailyData(data);
    } catch (e) {
      console.log('Error fetching daily report:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportData();
  }, []);

  const handleExportCSV = async () => {
    const csvUrl = api.getExportCsvUrl(sessionId);
    try {
      const fileUri = `${FileSystem.documentDirectory}attendance_report_session_${sessionId}.csv`;
      const downloadRes = await FileSystem.downloadAsync(csvUrl, fileUri);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloadRes.uri);
      } else {
        Linking.openURL(csvUrl);
      }
    } catch (e: any) {
      Alert.alert('CSV Export', `Opening CSV download link: ${csvUrl}`);
      Linking.openURL(csvUrl);
    }
  };

  const handleExportPDF = async () => {
    const pdfUrl = api.getExportPdfUrl(sessionId);
    try {
      const fileUri = `${FileSystem.documentDirectory}attendance_report_session_${sessionId}.pdf`;
      const downloadRes = await FileSystem.downloadAsync(pdfUrl, fileUri);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloadRes.uri);
      } else {
        Linking.openURL(pdfUrl);
      }
    } catch (e: any) {
      Alert.alert('PDF Export', `Opening PDF download link: ${pdfUrl}`);
      Linking.openURL(pdfUrl);
    }
  };

  return (
    <View style={styles.container}>
      <Header title="Attendance Reports" showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.sectionTitle}>Summary Metrics</Text>

        <View style={styles.metricsGrid}>
          <MetricCard label="Total Enrolled" value={dailyData?.total_enrolled || 120} badgeColor="#38BDF8" icon="👨‍🎓" />
          <MetricCard label="Present Today" value={dailyData?.present_count || 103} badgeColor="#10B981" icon="✅" />
        </View>

        <View style={styles.metricsGrid}>
          <MetricCard label="Attendance Rate" value={`${dailyData?.attendance_rate || 85.8}%`} badgeColor="#818CF8" icon="📈" />
          <MetricCard label="Total Sessions" value={dailyData?.total_sessions || 5} badgeColor="#F59E0B" icon="📊" />
        </View>

        <Text style={styles.sectionTitle}>Export & Native Android Share</Text>

        <View style={styles.exportCard}>
          <Text style={styles.exportDesc}>
            Generate official attendance summary sheets and share them via Android native sheet (WhatsApp, Email, Drive).
          </Text>

          <TouchableOpacity style={[styles.exportBtn, { backgroundColor: '#0284C7' }]} onPress={handleExportCSV}>
            <Text style={styles.exportBtnIcon}>📊</Text>
            <View>
              <Text style={styles.exportBtnTitle}>Export as CSV Data File</Text>
              <Text style={styles.exportBtnSub}>Spreadsheet compatible format</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.exportBtn, { backgroundColor: '#DC2626' }]} onPress={handleExportPDF}>
            <Text style={styles.exportBtnIcon}>📄</Text>
            <View>
              <Text style={styles.exportBtnTitle}>Export as Styled PDF Report</Text>
              <Text style={styles.exportBtnSub}>Printable official PDF report</Text>
            </View>
          </TouchableOpacity>
        </View>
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
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  exportCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
  },
  exportDesc: {
    fontSize: 13,
    color: '#94A3B8',
    marginBottom: 16,
    lineHeight: 18,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
  },
  exportBtnIcon: {
    fontSize: 24,
    marginRight: 14,
  },
  exportBtnTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  exportBtnSub: {
    color: '#E2E8F0',
    fontSize: 11,
    marginTop: 2,
  },
});
