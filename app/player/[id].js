import { View, Text, Pressable, Dimensions, ScrollView } from 'react-native';
import { useCallback, useState, useRef, useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import YoutubePlayer from 'react-native-youtube-iframe';
import { Image } from 'expo-image';
import { usePlayerStore } from '../../stores/playerStore';
import { useFeedStore } from '../../stores/feedStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PLAYER_HEIGHT = SCREEN_WIDTH * (9 / 16);

export default function PlayerScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [isPlaying, setIsPlaying] = useState(true);
  const [showEndOverlay, setShowEndOverlay] = useState(false);
  const watchStartRef = useRef(Date.now());
  const logWatch = usePlayerStore((s) => s.logWatch);
  const videos = useFeedStore((s) => s.videos);

  // Find current video info from feed
  const currentVideo = videos.find((v) => v.youtube_id === id);

  // Get next video for "Up Next"
  const currentIndex = videos.findIndex((v) => v.youtube_id === id);
  const nextVideo = currentIndex >= 0 && currentIndex < videos.length - 1
    ? videos[currentIndex + 1]
    : videos[0];

  // End-screen protection: immediately overlay when video ends
  const onStateChange = useCallback((state) => {
    if (state === 'ended') {
      setShowEndOverlay(true);
      setIsPlaying(false);

      // Log the watch session
      const durationWatched = Math.round((Date.now() - watchStartRef.current) / 1000);
      logWatch(id, durationWatched, true);
    }
  }, [id]);

  // Navigate to next video
  const playNext = useCallback(() => {
    if (nextVideo) {
      setShowEndOverlay(false);
      setIsPlaying(true);
      watchStartRef.current = Date.now();
      router.replace(`/player/${nextVideo.youtube_id}`);
    } else {
      router.back();
    }
  }, [nextVideo, router]);

  // Log watch on navigate away
  useEffect(() => {
    return () => {
      const durationWatched = Math.round((Date.now() - watchStartRef.current) / 1000);
      if (durationWatched > 5) {
        logWatch(id, durationWatched, false);
      }
    };
  }, [id]);

  return (
    <View className="flex-1 bg-white">
      {/* Video Player */}
      <View className="bg-black relative">
        <YoutubePlayer
          videoId={id}
          height={PLAYER_HEIGHT}
          play={isPlaying}
          onChangeState={onStateChange}
          webViewProps={{
            allowsInlineMediaPlayback: true,
            mediaPlaybackRequiresUserAction: false,
          }}
          initialPlayerParams={{
            controls: true,
            rel: false,
            showClosedCaptions: false,
          }}
        />

        {/* End-screen protection overlay */}
        {showEndOverlay && (
          <Pressable
            onPress={playNext}
            className="absolute top-0 left-0 right-0 bg-black items-center justify-center"
            style={{ height: PLAYER_HEIGHT }}
          >
            <Text className="text-white text-lg font-bold mb-4">Up Next</Text>
            {nextVideo && (
              <View className="items-center">
                <Text className="text-white text-sm mb-2" numberOfLines={2}>
                  {nextVideo.custom_title || nextVideo.title}
                </Text>
                <Text className="text-white/60 text-xs mb-4">
                  {nextVideo.channel_name}
                </Text>
              </View>
            )}
            <View className="bg-[#FF0000] px-6 py-2 rounded-full">
              <Text className="text-white font-semibold">Play</Text>
            </View>
          </Pressable>
        )}
      </View>

      {/* Video Info */}
      <ScrollView className="flex-1 px-4 pt-3">
        <Text className="text-base font-semibold text-[#0F0F0F] leading-6" numberOfLines={3}>
          {currentVideo?.custom_title || currentVideo?.title || 'Loading...'}
        </Text>
        <Text className="text-xs text-[#606060] mt-1">
          {currentVideo?.channel_name || ''}
          {currentVideo?.view_count ? ` · ${formatViews(currentVideo.view_count)} views` : ''}
        </Text>

        {/* Divider */}
        <View className="h-px bg-[#E5E5E5] my-3" />

        {/* Back to feed button */}
        <Pressable
          onPress={() => router.back()}
          className="flex-row items-center py-2"
        >
          <Text className="text-sm text-[#606060]">← Back to feed</Text>
        </Pressable>

        {/* Up Next section */}
        {nextVideo && (
          <View className="mt-4">
            <Text className="text-sm font-semibold text-[#0F0F0F] mb-2">Up next</Text>
            <Pressable
              onPress={() => {
                setShowEndOverlay(false);
                setIsPlaying(true);
                watchStartRef.current = Date.now();
                router.replace(`/player/${nextVideo.youtube_id}`);
              }}
              className="flex-row"
            >
              <View className="w-40 h-[90px] rounded-lg bg-gray-200 mr-3 overflow-hidden">
                <Image
                  source={{ uri: nextVideo.custom_thumb || nextVideo.thumbnail_url }}
                  className="w-full h-full"
                  contentFit="cover"
                  cachePolicy="disk"
                />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-semibold text-[#0F0F0F]" numberOfLines={2}>
                  {nextVideo.custom_title || nextVideo.title}
                </Text>
                <Text className="text-xs text-[#606060] mt-1">{nextVideo.channel_name}</Text>
              </View>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function formatViews(count) {
  if (!count) return '0';
  if (count >= 1000000000) return `${(count / 1000000000).toFixed(1)}B`;
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return String(count);
}
