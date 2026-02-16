import { View, Text, Pressable } from 'react-native';
import { Image } from 'expo-image';

export default function VideoCard({ video, onPress }) {
  const thumbnail = video.custom_thumb || video.thumbnail_url;
  const title = video.custom_title || video.title;
  const duration = formatDuration(video.duration);
  const views = formatViews(video.view_count);
  const timeAgo = formatTimeAgo(video.added_at);

  return (
    <Pressable onPress={() => onPress(video.youtube_id)} className="mb-3">
      {/* Thumbnail container */}
      <View className="relative w-full" style={{ aspectRatio: 16 / 9 }}>
        <Image
          source={{ uri: thumbnail }}
          className="w-full h-full rounded-lg"
          contentFit="cover"
          transition={200}
          cachePolicy="disk"
        />
        {/* Duration badge */}
        {duration && (
          <View className="absolute bottom-1 right-1 bg-black/80 rounded px-1 py-0.5">
            <Text className="text-white text-xs font-medium">{duration}</Text>
          </View>
        )}
      </View>

      {/* Video info */}
      <View className="flex-row mt-2 px-3">
        {/* Channel avatar placeholder (gray circle) */}
        <View className="w-9 h-9 rounded-full bg-gray-300 mr-3 mt-0.5" />

        {/* Title and metadata */}
        <View className="flex-1">
          <Text
            className="text-sm font-semibold text-[#0F0F0F] leading-5"
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {title}
          </Text>
          <Text className="text-xs text-[#606060] mt-0.5" numberOfLines={1}>
            {video.channel_name}
            {views ? ` · ${views} views` : ''}
            {timeAgo ? ` · ${timeAgo}` : ''}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function formatDuration(seconds) {
  if (!seconds || seconds <= 0) return null;
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatViews(count) {
  if (!count) return null;
  if (count >= 1000000000) return `${(count / 1000000000).toFixed(1)}B`;
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return String(count);
}

function formatTimeAgo(dateString) {
  if (!dateString) return null;
  const diff = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  if (years > 0) return `${years} year${years > 1 ? 's' : ''} ago`;
  if (months > 0) return `${months} month${months > 1 ? 's' : ''} ago`;
  if (weeks > 0) return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} min ago`;
  return 'Just now';
}
