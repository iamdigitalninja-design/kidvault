import { View, Text } from 'react-native';

export default function BudgetExhausted() {
  return (
    <View className="flex-1 bg-indigo-950 items-center justify-center px-8">
      <Text className="text-6xl mb-6">😴</Text>
      <Text className="text-white text-3xl font-bold mb-4 text-center">
        See you tomorrow!
      </Text>
      <Text className="text-white/70 text-lg text-center leading-7">
        You've watched enough videos for today.{'\n'}
        Time to play outside! 🌳
      </Text>
    </View>
  );
}
