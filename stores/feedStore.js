import { create } from 'zustand';
import api from '../services/api';
import { cache } from '../services/cache';
import { useAppStore } from './appStore';

export const useFeedStore = create((set, get) => ({
  videos: [],
  loading: false,
  refreshing: false,
  error: null,

  fetchFeed: async () => {
    // Always use mood from appStore (synced via Telegram /calm /learn /fun)
    const mood = useAppStore.getState().mood || 'normal';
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

  loadMore: async () => {
    const { videos, loading } = get();
    if (loading) return;
    const mood = useAppStore.getState().mood || 'normal';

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
