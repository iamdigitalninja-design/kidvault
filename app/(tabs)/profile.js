import { View, Text } from 'react-native';

export default function ProfileScreen() {
  return (
    <View className="flex-1 bg-white items-center justify-center">
      <Text className="text-2xl font-bold text-[#0F0F0F]">
        You
      </Text>
      <Text className="text-sm text-[#606060] mt-2">
        Parent settings (PIN required)
      </Text>
    </View>
  );
}
