import { create } from 'zustand';
import api from '../services/api';

export const usePlayerStore = create((set, get) => ({
  currentVideo: null,
  isPlaying: false,
  showEndOverlay: false,

  setCurrentVideo: (video) =>
    set({ currentVideo: video, isPlaying: true, showEndOverlay: false }),

  setPlaying: (isPlaying) => set({ isPlaying }),

  showEndScreen: () => set({ showEndOverlay: true, isPlaying: false }),

  hideEndScreen: () => set({ showEndOverlay: false }),

  clearVideo: () =>
    set({ currentVideo: null, isPlaying: false, showEndOverlay: false }),

  // Log watch session to server
  logWatch: async (youtubeId, durationWatched, completed = false) => {
    try {
      await api.post('/video/watch', {
        youtube_id: youtubeId,
        duration_watched: durationWatched,
        completed,
      });
    } catch (error) {
      console.error('Watch log failed:', error.message);
    }
  },
}));
