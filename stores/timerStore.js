import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';

export const useTimerStore = create((set, get) => ({
  sessionStartTime: null,
  totalSessionMinutes: 0,
  dailyTotalMinutes: 0,
  dailyDate: null,
  dailyBudget: 120,
  dimmingStartMin: 30,
  grayscaleStartMin: 60,
  breakIntervalMin: 20,
  eyeCareState: 'NORMAL', // NORMAL, DIMMING_LIGHT, DIMMING_MODERATE, DIMMING_HEAVY, GRAYSCALE, BUDGET_EXHAUSTED, OUTSIDE_SCHEDULE
  overlayOpacity: 0,
  showBreakReminder: false,
  lastBreakTime: null,
  scheduleWindows: [],
  isOutsideSchedule: false,
  isBudgetExhausted: false,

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
    const { sessionStartTime, dailyTotalMinutes, dailyBudget, scheduleWindows, dimmingStartMin, grayscaleStartMin, breakIntervalMin } = get();
    if (!sessionStartTime) return;

    const sessionMinutes = (Date.now() - sessionStartTime) / 60000;
    const totalMinutes = dailyTotalMinutes + sessionMinutes;

    // Check if daily budget is exhausted
    if (totalMinutes >= dailyBudget) {
      set({
        totalSessionMinutes: sessionMinutes,
        eyeCareState: 'BUDGET_EXHAUSTED',
        overlayOpacity: 0,
        isBudgetExhausted: true,
      });
      return;
    }

    // Check schedule windows
    if (scheduleWindows.length > 0) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const inWindow = scheduleWindows.some((w) => {
        const [startH, startM] = w.start.split(':').map(Number);
        const [endH, endM] = w.end.split(':').map(Number);
        const startMin = startH * 60 + startM;
        const endMin = endH * 60 + endM;
        return currentMinutes >= startMin && currentMinutes < endMin;
      });

      if (!inWindow) {
        set({
          totalSessionMinutes: sessionMinutes,
          eyeCareState: 'OUTSIDE_SCHEDULE',
          overlayOpacity: 0,
          isOutsideSchedule: true,
        });
        return;
      } else {
        set({ isOutsideSchedule: false });
      }
    }

    // Calculate eye care state using configurable thresholds
    // Dimming phases span from dimmingStartMin to grayscaleStartMin in 3 equal segments
    const dimmingRange = grayscaleStartMin - dimmingStartMin;
    const phaseLength = dimmingRange / 3;
    const heavyStart = dimmingStartMin + phaseLength * 2;
    const moderateStart = dimmingStartMin + phaseLength;

    let eyeCareState = 'NORMAL';
    let overlayOpacity = 0;

    if (sessionMinutes >= grayscaleStartMin) {
      eyeCareState = 'GRAYSCALE';
      overlayOpacity = 0.5;
    } else if (sessionMinutes >= heavyStart) {
      eyeCareState = 'DIMMING_HEAVY';
      overlayOpacity = 0.35 + ((sessionMinutes - heavyStart) / phaseLength) * 0.15;
    } else if (sessionMinutes >= moderateStart) {
      eyeCareState = 'DIMMING_MODERATE';
      overlayOpacity = 0.15 + ((sessionMinutes - moderateStart) / phaseLength) * 0.2;
    } else if (sessionMinutes >= dimmingStartMin) {
      eyeCareState = 'DIMMING_LIGHT';
      overlayOpacity = ((sessionMinutes - dimmingStartMin) / phaseLength) * 0.15;
    }

    set({
      totalSessionMinutes: sessionMinutes,
      isBudgetExhausted: false,
      eyeCareState,
      overlayOpacity,
    });

    // Break reminder every N minutes
    const { lastBreakTime } = get();
    if (sessionMinutes > 0 && sessionMinutes % breakIntervalMin < 0.02 && (!lastBreakTime || Date.now() - lastBreakTime > 60000)) {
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
      isBudgetExhausted: false,
      isOutsideSchedule: false,
    });
  },

  // Update settings from appStore
  updateSettings: (settings) => {
    if (!settings) return;
    set({
      dailyBudget: settings.daily_time_budget || 120,
      scheduleWindows: settings.schedule_windows || [],
      dimmingStartMin: settings.dimming_start_min || 30,
      grayscaleStartMin: settings.grayscale_start_min || 60,
      breakIntervalMin: settings.break_interval_min || 20,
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
            // Resume — adjust sessionStartTime to preserve accumulated minutes
            const { totalSessionMinutes } = get();
            const adjustedStart = Date.now() - totalSessionMinutes * 60000;
            set({ sessionStartTime: adjustedStart });
          }
        }
      });
    }
  },
}));
