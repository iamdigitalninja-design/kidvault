import { View, Text, Pressable, Animated } from 'react-native';
import { useEffect, useRef } from 'react';
import { useTimerStore } from '../stores/timerStore';

export default function BreakReminder() {
  const showBreakReminder = useTimerStore((s) => s.showBreakReminder);
  const dismissBreak = useTimerStore((s) => s.dismissBreak);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (showBreakReminder) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();

      // Auto-dismiss after 10 seconds
      const timer = setTimeout(() => {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }).start(() => dismissBreak());
      }, 10000);

      return () => clearTimeout(timer);
    }
  }, [showBreakReminder]);

  if (!showBreakReminder) return null;

  return (
    <Animated.View
      className="absolute top-0 left-0 right-0 bottom-0 bg-blue-900/90 items-center justify-center"
      style={{ opacity: fadeAnim, zIndex: 1000 }}
    >
      <Text className="text-6xl mb-4">🦉</Text>
      <Text className="text-white text-2xl font-bold mb-2">Time for a break!</Text>
      <Text className="text-white/80 text-lg mb-6">Look away from the screen</Text>
      <Text className="text-white/60 text-base mb-8">Stretch your arms and legs 🙆</Text>
      <Pressable
        onPress={() => {
          fadeAnim.setValue(0);
          dismissBreak();
        }}
        className="bg-white/20 px-8 py-3 rounded-full"
      >
        <Text className="text-white text-base font-semibold">I'm ready!</Text>
      </Pressable>
    </Animated.View>
  );
}
