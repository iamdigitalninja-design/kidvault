import { create } from 'zustand';
import api from '../services/api';
import { cache } from '../services/cache';

export const useAppStore = create((set, get) => ({
  mood: 'normal',
  nowPlaying: null,
  settings: null,
  settingsLoaded: false,
  isPaused: false,

  // Fetch settings from server
  fetchSettings: async () => {
    try {
      const { data } = await api.get('/settings');
      set({ settings: data, settingsLoaded: true });
      await cache.set('settings', data, 1440);
    } catch (error) {
      console.error('Settings fetch failed:', error.message);
      const cached = await cache.get('settings');
      if (cached) set({ settings: cached, settingsLoaded: true });
    }
  },

  // Poll remote status (every 5 seconds)
  pollRemote: async () => {
    try {
      const { data } = await api.get('/remote/status');
      const { now_playing, current_mood } = data;

      set({ mood: current_mood || 'normal' });

      // If now_playing changed, navigate to that video
      const prev = get().nowPlaying;
      if (now_playing && now_playing !== prev) {
        set({ nowPlaying: now_playing });
      } else if (!now_playing && prev) {
        set({ nowPlaying: null });
      }
    } catch (error) {
      // Silent fail on poll — don't spam errors
    }
  },

  setMood: (mood) => set({ mood }),
  setPaused: (isPaused) => set({ isPaused }),
  clearNowPlaying: () => set({ nowPlaying: null }),
}));
