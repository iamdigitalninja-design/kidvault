import { View, Text } from 'react-native';

export default function ScheduleLock({ nextTime, nextWindow }) {
  const timeStr = nextTime || nextWindow?.start || 'later';

  return (
    <View className="flex-1 bg-indigo-950 items-center justify-center px-8">
      <Text className="text-6xl mb-6">⏰</Text>
      <Text className="text-white text-3xl font-bold mb-4 text-center">
        Come back at {timeStr}!
      </Text>
      <Text className="text-white/70 text-lg text-center leading-7">
        It's not video time right now.{'\n'}
        Go play and have fun! 🎨
      </Text>
    </View>
  );
}
