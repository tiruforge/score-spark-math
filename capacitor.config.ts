import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tirumalarao.mathmatch',
  appName: 'MathMatch',
  webDir: 'dist',
  server: {
    url: 'https://c88f5c88-bade-4e19-822e-b183f6db8ae0.lovableproject.com?forceHideBadge=true',
    cleartext: true,
  },
  android: {
    // Android 16 (API 36) compatibility
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    adjustMarginsForEdgeToEdge: 'auto',
  },
};

export default config;

