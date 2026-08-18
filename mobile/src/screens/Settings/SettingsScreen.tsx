import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Header } from '../../components/Header';
import { useAttendance } from '../../store/AttendanceContext';
import { api } from '../../api/client';

export const SettingsScreen = ({ navigation }: any) => {
  const { settings, updateSettings } = useAttendance();

  const [baseUrlInput, setBaseUrlInput] = useState(settings.apiBaseUrl);
  const [recThreshold, setRecThreshold] = useState(settings.recognitionThreshold.toString());
  const [minFrames, setMinFrames] = useState(settings.minConfirmationFrames.toString());
  const [processFps, setProcessFps] = useState(settings.processFps.toString());

  const handleSaveSettings = async () => {
    const thresh = parseFloat(recThreshold);
    const frames = parseInt(minFrames, 10);
    const fps = parseInt(processFps, 10);

    if (isNaN(thresh) || thresh < 0.1 || thresh > 0.95) {
      Alert.alert('Invalid Threshold', 'Recognition threshold must be between 0.10 and 0.95');
      return;
    }

    updateSettings({
      apiBaseUrl: baseUrlInput.trim(),
      recognitionThreshold: thresh,
      minConfirmationFrames: frames || 5,
      processFps: fps || 5,
    });

    try {
      await api.updateBackendSettings({
        recognition_threshold: thresh,
        min_confirmation_frames: frames || 5,
        process_fps: fps || 5,
      });
      Alert.alert('Settings Saved', 'Updated local app and backend ArcFace model configuration.');
    } catch (e: any) {
      Alert.alert('Notice', 'App network settings saved locally.');
    }
  };

  return (
    <View style={styles.container}>
      <Header title="System Settings" showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.sectionTitle}>Network Configuration</Text>

        <View style={styles.card}>
          <Text style={styles.label}>FastAPI Backend Base URL</Text>
          <TextInput
            style={styles.input}
            placeholder="http://192.168.1.100:8000"
            placeholderTextColor="#64748B"
            value={baseUrlInput}
            onChangeText={setBaseUrlInput}
            autoCapitalize="none"
          />

          <View style={styles.ipGuideBox}>
            <Text style={styles.ipGuideTitle}>📌 How to find Windows 11 LAN IP:</Text>
            <Text style={styles.ipGuideStep}>1. Open Windows Command Prompt (`cmd`).</Text>
            <Text style={styles.ipGuideStep}>2. Type `ipconfig` and press Enter.</Text>
            <Text style={styles.ipGuideStep}>3. Look for `IPv4 Address` under your Wi-Fi or Ethernet adapter (e.g. `192.168.1.105`).</Text>
            <Text style={styles.ipGuideStep}>4. Set URL to `http://192.168.1.105:8000` so your physical Android device can connect!</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>ArcFace Recognition Hyperparameters</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Recognition Threshold (Cosine Similarity)</Text>
          <TextInput
            style={styles.input}
            placeholder="0.45"
            placeholderTextColor="#64748B"
            value={recThreshold}
            onChangeText={setRecThreshold}
            keyboardType="numeric"
          />
          <Text style={styles.hintText}>Default: 0.45. Higher values require stricter facial similarity.</Text>

          <Text style={styles.label}>Minimum Confirmation Frames</Text>
          <TextInput
            style={styles.input}
            placeholder="5"
            placeholderTextColor="#64748B"
            value={minFrames}
            onChangeText={setMinFrames}
            keyboardType="numeric"
          />
          <Text style={styles.hintText}>Default: 5. Student must be tracked across N frames to mark present.</Text>

          <Text style={styles.label}>Video Process FPS Sampling</Text>
          <TextInput
            style={styles.input}
            placeholder="5"
            placeholderTextColor="#64748B"
            value={processFps}
            onChangeText={setProcessFps}
            keyboardType="numeric"
          />
          <Text style={styles.hintText}>Default: 5 FPS. Controls frame extraction rate during video scanning.</Text>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSaveSettings}>
          <Text style={styles.saveBtnText}>Save Settings</Text>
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
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CBD5E1',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    padding: 12,
    color: '#F8FAFC',
    fontSize: 14,
    marginBottom: 6,
  },
  hintText: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 14,
  },
  ipGuideBox: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 12,
    marginTop: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#38BDF8',
  },
  ipGuideTitle: {
    color: '#38BDF8',
    fontWeight: '700',
    fontSize: 12,
    marginBottom: 6,
  },
  ipGuideStep: {
    color: '#94A3B8',
    fontSize: 11,
    marginBottom: 4,
    lineHeight: 16,
  },
  saveBtn: {
    backgroundColor: '#0284C7',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
