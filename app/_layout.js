import '../global.css';
import { useEffect, useRef } from 'react';
import { View, AppState } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import EyeCareOverlay from '../components/EyeCareOverlay';
import BreakReminder from '../components/BreakReminder';
import BudgetExhausted from '../components/BudgetExhausted';
import ScheduleLock from '../components/ScheduleLock';
import { useTimerStore } from '../stores/timerStore';
import { useAppStore } from '../stores/appStore';

export default function RootLayout() {
  const router = useRouter();
  const timerRef = useRef(null);
  const pollRef = useRef(null);
  const startSession = useTimerStore((s) => s.startSession);
  const tick = useTimerStore((s) => s.tick);
  const handleAppStateChange = useTimerStore((s) => s.handleAppStateChange);
  const updateSettings = useTimerStore((s) => s.updateSettings);
  const isBudgetExhausted = useTimerStore((s) => s.isBudgetExhausted);
  const isOutsideSchedule = useTimerStore((s) => s.isOutsideSchedule);
  const scheduleWindows = useTimerStore((s) => s.scheduleWindows);
  const fetchSettings = useAppStore((s) => s.fetchSettings);
  const settings = useAppStore((s) => s.settings);
  const pollRemote = useAppStore((s) => s.pollRemote);
  const nowPlaying = useAppStore((s) => s.nowPlaying);
  const clearNowPlaying = useAppStore((s) => s.clearNowPlaying);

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

  // Sync settings into timer store when they load
  useEffect(() => {
    if (settings) {
      updateSettings(settings);
    }
  }, [settings]);

  // Navigate to video when parent sends /play via Telegram
  useEffect(() => {
    if (nowPlaying) {
      router.push(`/player/${nowPlaying}`);
      clearNowPlaying();
    }
  }, [nowPlaying]);

  // Find the next schedule window for ScheduleLock display
  const getNextWindow = () => {
    if (!scheduleWindows || scheduleWindows.length === 0) return null;
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    for (const w of scheduleWindows) {
      const [startH, startM] = w.start.split(':').map(Number);
      const startMin = startH * 60 + startM;
      if (startMin > currentMinutes) return w.start;
    }
    // If past all windows, next is tomorrow's first window
    return scheduleWindows[0]?.start || null;
  };

  // Budget exhausted — full lock screen
  if (isBudgetExhausted) {
    return (
      <View className="flex-1">
        <StatusBar style="dark" backgroundColor="#FFFFFF" />
        <BudgetExhausted />
      </View>
    );
  }

  // Outside schedule — lock screen
  if (isOutsideSchedule) {
    return (
      <View className="flex-1">
        <StatusBar style="dark" backgroundColor="#FFFFFF" />
        <ScheduleLock nextTime={getNextWindow()} />
      </View>
    );
  }

  return (
    <View className="flex-1">
      <StatusBar style="dark" backgroundColor="#FFFFFF" />
      <Stack screenOptions={{ headerShown: false }} />
      <EyeCareOverlay />
      <BreakReminder />
    </View>
  );
}
