import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.softsteps.aac',
  appName: 'Soft Steps',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      backgroundColor: '#F7F7F2',
      showSpinner: false,
      launchAutoHide: true,
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#F7F7F2',
      overlaysWebView: false,
    },
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#F7F7F2',
  },
  ios: {
    contentInset: 'automatic',
    preferredContentMode: 'mobile',
    backgroundColor: '#F7F7F2',
    scheme: 'Soft Steps',
  },
}

export default config
