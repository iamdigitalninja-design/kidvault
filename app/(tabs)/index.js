import { View, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { useEffect, useCallback } from 'react';
import { useRouter } from 'expo-router';
import VideoCard from '../../components/VideoCard';
import MoodIndicator from '../../components/MoodIndicator';
import { useFeedStore } from '../../stores/feedStore';
import { useAppStore } from '../../stores/appStore';

export default function HomeScreen() {
  const router = useRouter();
  const { videos, loading, refreshing, fetchFeed, refreshFeed, loadMore } = useFeedStore();
  const mood = useAppStore((s) => s.mood);

  useEffect(() => {
    fetchFeed();
  }, [mood]);

  const handleVideoPress = useCallback((youtubeId) => {
    router.push(`/player/${youtubeId}`);
  }, [router]);

  const renderHeader = () => (
    <View className="flex-row items-center justify-between px-4 py-2 bg-white">
      {/* YouTube-style logo area */}
      <View className="flex-row items-center">
        <View className="w-7 h-5 bg-[#FF0000] rounded items-center justify-center mr-1">
          <View className="w-0 h-0 border-l-[6px] border-l-white border-t-[4px] border-t-transparent border-b-[4px] border-b-transparent ml-0.5" />
        </View>
      </View>
      <MoodIndicator mood={mood} />
    </View>
  );

  const renderVideo = useCallback(({ item }) => (
    <VideoCard video={item} onPress={handleVideoPress} />
  ), [handleVideoPress]);

  if (loading && videos.length === 0) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#FF0000" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <FlatList
        data={videos}
        renderItem={renderVideo}
        keyExtractor={(item) => item.youtube_id}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshFeed}
            colors={['#FF0000']}
            tintColor="#FF0000"
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 16 }}
      />
    </View>
  );
}
