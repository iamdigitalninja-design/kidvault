import { View, Text } from 'react-native';

export default function HomeScreen() {
  return (
    <View className="flex-1 bg-white items-center justify-center">
      <Text className="text-2xl font-bold text-[#0F0F0F]">
        KidVault Home
      </Text>
      <Text className="text-sm text-[#606060] mt-2">
        Feed will appear here
      </Text>
    </View>
  );
}
