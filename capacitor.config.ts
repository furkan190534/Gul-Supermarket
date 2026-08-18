import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gulsupermarket.app',
  appName: 'GUL Supermarket',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
