import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';

export const useTimerStore = create((set, get) => ({
  sessionStartTime: null,
  totalSessionMinutes: 0,
  dailyTotalMinutes: 0,
  dailyDate: null,
  eyeCareState: 'NORMAL', // NORMAL, DIMMING_LIGHT, DIMMING_MODERATE, DIMMING_HEAVY, GRAYSCALE, BUDGET_EXHAUSTED, OUTSIDE_SCHEDULE
  overlayOpacity: 0,
  showBreakReminder: false,
  lastBreakTime: null,

  // Initialize session timer
  startSession: async () => {
    const now = Date.now();
    set({ sessionStartTime: now });

    // Load daily total from storage
    const stored = await AsyncStorage.getItem('dailyTimer');
    if (stored) {
      const { date, minutes } = JSON.parse(stored);
      const today = new Date().toDateString();
      if (date === today) {
        set({ dailyTotalMinutes: minutes, dailyDate: today });
      } else {
        // New day — reset
        set({ dailyTotalMinutes: 0, dailyDate: today });
        await AsyncStorage.setItem('dailyTimer', JSON.stringify({ date: today, minutes: 0 }));
      }
    } else {
      const today = new Date().toDateString();
      set({ dailyDate: today });
    }
  },

  // Called every second by the timer interval
  tick: () => {
    const { sessionStartTime, dailyTotalMinutes, dailyDate } = get();
    if (!sessionStartTime) return;

    const sessionMinutes = (Date.now() - sessionStartTime) / 60000;
    const totalMinutes = dailyTotalMinutes + sessionMinutes;

    // Calculate eye care state
    let eyeCareState = 'NORMAL';
    let overlayOpacity = 0;

    if (sessionMinutes >= 60) {
      eyeCareState = 'GRAYSCALE';
      overlayOpacity = 0.5;
    } else if (sessionMinutes >= 50) {
      eyeCareState = 'DIMMING_HEAVY';
      overlayOpacity = 0.35 + ((sessionMinutes - 50) / 10) * 0.15;
    } else if (sessionMinutes >= 40) {
      eyeCareState = 'DIMMING_MODERATE';
      overlayOpacity = 0.15 + ((sessionMinutes - 40) / 10) * 0.2;
    } else if (sessionMinutes >= 30) {
      eyeCareState = 'DIMMING_LIGHT';
      overlayOpacity = ((sessionMinutes - 30) / 10) * 0.15;
    }

    set({
      totalSessionMinutes: sessionMinutes,
      eyeCareState,
      overlayOpacity,
    });

    // Break reminder every 20 minutes
    const { lastBreakTime } = get();
    const breakInterval = 20;
    if (sessionMinutes > 0 && sessionMinutes % breakInterval < 0.02 && (!lastBreakTime || Date.now() - lastBreakTime > 60000)) {
      set({ showBreakReminder: true, lastBreakTime: Date.now() });
    }
  },

  dismissBreak: () => set({ showBreakReminder: false }),

  // Reset timer (parent command via Telegram /reset)
  resetTimer: () => {
    set({
      sessionStartTime: Date.now(),
      totalSessionMinutes: 0,
      eyeCareState: 'NORMAL',
      overlayOpacity: 0,
    });
  },

  // Save daily total when app backgrounds
  saveDailyTotal: async () => {
    const { dailyTotalMinutes, totalSessionMinutes, dailyDate } = get();
    const total = dailyTotalMinutes + totalSessionMinutes;
    const today = new Date().toDateString();
    await AsyncStorage.setItem('dailyTimer', JSON.stringify({
      date: dailyDate || today,
      minutes: total,
    }));
  },

  // Handle app state changes (background/foreground)
  handleAppStateChange: (nextState) => {
    const { sessionStartTime } = get();

    if (nextState === 'background' || nextState === 'inactive') {
      // Save total and record background time
      get().saveDailyTotal();
      AsyncStorage.setItem('lastBackgroundTime', String(Date.now()));
    } else if (nextState === 'active') {
      // Check how long app was in background
      AsyncStorage.getItem('lastBackgroundTime').then((bgTime) => {
        if (bgTime) {
          const bgDuration = (Date.now() - parseInt(bgTime)) / 60000;
          if (bgDuration > 10) {
            // Reset dimming if gone 10+ minutes, but keep daily budget
            get().resetTimer();
          } else {
            // Resume from where we left off
            set({ sessionStartTime: Date.now() });
          }
        }
      });
    }
  },
}));
