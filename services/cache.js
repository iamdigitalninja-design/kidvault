import AsyncStorage from '@react-native-async-storage/async-storage';

// Cache service with TTL support
// Stores data in AsyncStorage with expiry timestamps
// Default TTL: 24 hours (1440 minutes)
export const cache = {
  async get(key) {
    try {
      const raw = await AsyncStorage.getItem(`cache:${key}`);
      if (!raw) return null;
      const { data, expiry } = JSON.parse(raw);
      if (Date.now() > expiry) {
        await this.delete(key);
        return null;
      }
      return data;
    } catch (error) {
      console.error('Cache get error:', error.message);
      return null;
    }
  },

  async set(key, data, ttlMinutes = 1440) {
    try {
      await AsyncStorage.setItem(
        `cache:${key}`,
        JSON.stringify({
          data,
          expiry: Date.now() + ttlMinutes * 60 * 1000,
        })
      );
    } catch (error) {
      console.error('Cache set error:', error.message);
    }
  },

  async delete(key) {
    try {
      await AsyncStorage.removeItem(`cache:${key}`);
    } catch (error) {
      console.error('Cache delete error:', error.message);
    }
  },
};
