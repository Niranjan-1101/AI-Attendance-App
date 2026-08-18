import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';

import { LoginScreen } from '../screens/Login/LoginScreen';
import { DashboardScreen } from '../screens/Dashboard/DashboardScreen';
import { RegisterStudentScreen } from '../screens/RegisterStudent/RegisterStudentScreen';
import { StudentsListScreen } from '../screens/Students/StudentsListScreen';
import { TakeAttendanceScreen } from '../screens/Attendance/TakeAttendanceScreen';
import { AttendanceResultScreen } from '../screens/AttendanceResult/AttendanceResultScreen';
import { AttendanceHistoryScreen } from '../screens/History/AttendanceHistoryScreen';
import { ReportsScreen } from '../screens/Reports/ReportsScreen';
import { SettingsScreen } from '../screens/Settings/SettingsScreen';

const Stack = createNativeStackNavigator();

export const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
        <Stack.Screen name="RegisterStudent" component={RegisterStudentScreen} />
        <Stack.Screen name="Students" component={StudentsListScreen} />
        <Stack.Screen name="TakeAttendance" component={TakeAttendanceScreen} />
        <Stack.Screen name="AttendanceResult" component={AttendanceResultScreen} />
        <Stack.Screen name="History" component={AttendanceHistoryScreen} />
        <Stack.Screen name="Reports" component={ReportsScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
