import { View, FlatList, ActivityIndicator, RefreshControl, Text } from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'expo-router';
import ShortCard from '../../components/ShortCard';
import api from '../../services/api';

export default function ShortsScreen() {
  const router = useRouter();
  const [shorts, setShorts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchShorts = async () => {
    try {
      const { data } = await api.get('/feed', { params: { limit: 20, mood: 'normal' } });
      // Filter for short videos only (is_short flag or duration < 60s)
      const shortVideos = (data.videos || []).filter(
        (v) => v.is_short || (v.duration && v.duration < 60)
      );
      setShorts(shortVideos);
    } catch (error) {
      console.error('Shorts fetch failed:', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShorts();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchShorts();
    setRefreshing(false);
  };

  const handlePress = useCallback((youtubeId) => {
    router.push(`/player/${youtubeId}`);
  }, [router]);

  const renderShort = useCallback(({ item }) => (
    <ShortCard video={item} onPress={handlePress} />
  ), [handlePress]);

  if (loading) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#FF0000" />
      </View>
    );
  }

  if (shorts.length === 0) {
    return (
      <View className="flex-1 bg-white items-center justify-center px-8">
        <Text className="text-5xl mb-4">⚡</Text>
        <Text className="text-lg text-[#606060] text-center">
          No short videos yet
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <FlatList
        data={shorts}
        renderItem={renderShort}
        keyExtractor={(item) => item.youtube_id}
        numColumns={2}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#FF0000']}
            tintColor="#FF0000"
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 4, paddingTop: 8, paddingBottom: 16 }}
      />
    </View>
  );
}
