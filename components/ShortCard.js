import { View, Text, Pressable, Dimensions } from 'react-native';
import { Image } from 'expo-image';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH / 2 - 6; // 2 columns with gap

export default function ShortCard({ video, onPress }) {
  const thumbnail = video.custom_thumb || video.thumbnail_url;
  const title = video.custom_title || video.title;

  return (
    <Pressable
      onPress={() => onPress(video.youtube_id)}
      className="mb-2 mx-0.5"
      style={{ width: CARD_WIDTH }}
    >
      {/* Vertical thumbnail (9:16 aspect ratio) */}
      <View className="relative rounded-lg overflow-hidden" style={{ width: CARD_WIDTH, height: CARD_WIDTH * (16 / 9) }}>
        <Image
          source={{ uri: thumbnail }}
          className="w-full h-full"
          contentFit="cover"
          transition={200}
          cachePolicy="disk"
        />

        {/* Title overlay at bottom */}
        <View className="absolute bottom-0 left-0 right-0 p-2 bg-black/40">
          <Text className="text-white text-xs font-semibold" numberOfLines={2}>
            {title}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
