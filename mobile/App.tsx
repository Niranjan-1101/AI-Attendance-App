import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider, MD3DarkTheme } from 'react-native-paper';
import { AttendanceProvider } from './src/store/AttendanceContext';
import { AppNavigator } from './src/navigation/AppNavigator';

const theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#0284C7',
    secondary: '#10B981',
    background: '#0F172A',
    surface: '#1E293B',
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <AttendanceProvider>
          <StatusBar style="light" backgroundColor="#0F172A" />
          <AppNavigator />
        </AttendanceProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
