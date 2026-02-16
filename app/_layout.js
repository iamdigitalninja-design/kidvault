import '../global.css';
import { useEffect, useRef } from 'react';
import { View, AppState } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import EyeCareOverlay from '../components/EyeCareOverlay';
import BreakReminder from '../components/BreakReminder';
import { useTimerStore } from '../stores/timerStore';
import { useAppStore } from '../stores/appStore';

export default function RootLayout() {
  const timerRef = useRef(null);
  const pollRef = useRef(null);
  const startSession = useTimerStore((s) => s.startSession);
  const tick = useTimerStore((s) => s.tick);
  const handleAppStateChange = useTimerStore((s) => s.handleAppStateChange);
  const fetchSettings = useAppStore((s) => s.fetchSettings);
  const pollRemote = useAppStore((s) => s.pollRemote);

  useEffect(() => {
    // Initialize session timer and settings
    startSession();
    fetchSettings();

    // Tick every second for eye-care dimming
    timerRef.current = setInterval(tick, 1000);

    // Poll remote status every 5 seconds
    pollRef.current = setInterval(pollRemote, 5000);

    // Listen for app state changes
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      clearInterval(timerRef.current);
      clearInterval(pollRef.current);
      subscription?.remove();
    };
  }, []);

  return (
    <View className="flex-1">
      <StatusBar style="dark" backgroundColor="#FFFFFF" />
      <Stack screenOptions={{ headerShown: false }} />
      <EyeCareOverlay />
      <BreakReminder />
    </View>
  );
}
