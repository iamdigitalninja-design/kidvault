import { View, Text } from 'react-native';

const MOODS = {
  normal: { emoji: '🎵', label: 'Normal' },
  calm: { emoji: '😌', label: 'Calm' },
  learn: { emoji: '📚', label: 'Learn' },
  fun: { emoji: '🎮', label: 'Fun' },
};

export default function MoodIndicator({ mood }) {
  const { emoji, label } = MOODS[mood] || MOODS.normal;

  return (
    <View className="flex-row items-center bg-gray-100 rounded-full px-3 py-1">
      <Text className="text-sm mr-1">{emoji}</Text>
      <Text className="text-xs font-medium text-[#606060]">{label}</Text>
    </View>
  );
}
