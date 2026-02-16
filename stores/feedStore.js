import { create } from 'zustand';
import api from '../services/api';
import { cache } from '../services/cache';

export const useFeedStore = create((set, get) => ({
  videos: [],
  loading: false,
  refreshing: false,
  mood: 'normal',
  error: null,

  fetchFeed: async () => {
    const { mood } = get();
    set({ loading: true, error: null });

    try {
      const { data } = await api.get('/feed', {
        params: { limit: 20, mood },
      });
      const videos = data.videos || [];
      set({ videos, loading: false });

      // Cache for offline use
      await cache.set('feed', videos, 1440); // 24h TTL
    } catch (error) {
      console.error('Feed fetch failed:', error.message);

      // Fall back to cached data — NEVER show empty screen
      const cached = await cache.get('feed');
      if (cached) {
        set({ videos: cached, loading: false });
      } else {
        set({ loading: false, error: 'Failed to load feed' });
      }
    }
  },

  refreshFeed: async () => {
    set({ refreshing: true });
    await get().fetchFeed();
    set({ refreshing: false });
  },

  setMood: (mood) => set({ mood }),

  loadMore: async () => {
    const { videos, mood, loading } = get();
    if (loading) return;

    try {
      const { data } = await api.get('/feed', {
        params: { limit: 20, offset: videos.length, mood },
      });
      const newVideos = data.videos || [];
      if (newVideos.length > 0) {
        set({ videos: [...videos, ...newVideos] });
      }
    } catch (error) {
      console.error('Load more failed:', error.message);
    }
  },
}));
