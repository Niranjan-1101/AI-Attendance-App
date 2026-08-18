import { SystemSettings } from '../types';

export const DEFAULT_SETTINGS: SystemSettings = {
  // Configurable for local LAN test on Android device (e.g. http://192.168.1.100:8000)
  apiBaseUrl: 'http://10.0.2.2:8000', // Default Android Emulator host IP or 192.168.x.x LAN IP
  recognitionThreshold: 0.45,
  minConfirmationFrames: 5,
  processFps: 5
};

export const getApiUrl = (baseUrl: string, path: string): string => {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanPath = path.replace(/^\/+/, '');
  return `${cleanBase}/api/${cleanPath}`;
};
