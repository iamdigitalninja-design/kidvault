import { View, Text, Pressable } from 'react-native';

export default function VoiceSearchButton({ onPress }) {
  return (
    <Pressable
      onPress={onPress}
      className="w-10 h-10 items-center justify-center rounded-full bg-gray-100 active:bg-gray-200"
    >
      <Text className="text-xl">🎤</Text>
    </Pressable>
  );
}
