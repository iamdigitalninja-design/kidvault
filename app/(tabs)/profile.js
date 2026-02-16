import { View, Text, ScrollView, Pressable } from 'react-native';
import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import PinGate from '../../components/PinGate';
import { useAppStore } from '../../stores/appStore';
import { useTimerStore } from '../../stores/timerStore';

export default function ProfileScreen() {
  const [authenticated, setAuthenticated] = useState(false);
  const [showPinGate, setShowPinGate] = useState(false);
  const { settings, fetchSettings, mood } = useAppStore();
  const { dailyTotalMinutes, totalSessionMinutes, resetTimer } = useTimerStore();

  // Reset auth when leaving the tab
  useFocusEffect(
    useCallback(() => {
      return () => setAuthenticated(false);
    }, [])
  );

  const handleProfilePress = () => {
    if (!authenticated) {
      setShowPinGate(true);
    }
  };

  const handlePinSuccess = () => {
    setAuthenticated(true);
    setShowPinGate(false);
    fetchSettings();
  };

  const formatTime = (minutes) => {
    const hrs = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m`;
  };

  const dailyBudget = settings?.daily_time_budget || 120;
  const scheduleWindows = settings?.schedule_windows || [];
  const countryWhitelist = settings?.country_whitelist || [];

  // Unauthenticated view — mimics YouTube's "You" tab
  if (!authenticated) {
    return (
      <View className="flex-1 bg-white">
        <View className="px-4 pt-4 pb-2">
          <Text className="text-2xl font-bold text-[#0F0F0F]">You</Text>
        </View>

        <View className="flex-1 items-center justify-center px-8">
          {/* Profile avatar */}
          <View className="w-24 h-24 rounded-full bg-gray-200 items-center justify-center mb-4">
            <Text className="text-4xl">👤</Text>
          </View>
          <Text className="text-lg font-semibold text-[#0F0F0F] mb-1">Parent Settings</Text>
          <Text className="text-sm text-[#606060] text-center mb-6">
            Manage screen time, content controls, and viewing schedule
          </Text>
          <Pressable
            onPress={handleProfilePress}
            className="bg-[#FF0000] rounded-full px-8 py-3 active:opacity-80"
          >
            <Text className="text-white font-semibold text-base">🔒 Unlock Settings</Text>
          </Pressable>
        </View>

        <PinGate
          visible={showPinGate}
          onSuccess={handlePinSuccess}
          onCancel={() => setShowPinGate(false)}
        />
      </View>
    );
  }

  // Authenticated view — parent settings dashboard
  return (
    <View className="flex-1 bg-white">
      <View className="px-4 pt-4 pb-2 flex-row items-center justify-between">
        <Text className="text-2xl font-bold text-[#0F0F0F]">Settings</Text>
        <Pressable
          onPress={() => setAuthenticated(false)}
          className="bg-gray-100 rounded-full px-4 py-2"
        >
          <Text className="text-sm text-[#606060]">🔒 Lock</Text>
        </Pressable>
      </View>

      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
        {/* Screen Time Section */}
        <View className="bg-gray-50 rounded-xl p-4 mb-4">
          <Text className="text-base font-semibold text-[#0F0F0F] mb-3">⏱️ Screen Time</Text>

          <View className="flex-row justify-between mb-2">
            <Text className="text-sm text-[#606060]">Today's usage</Text>
            <Text className="text-sm font-semibold text-[#0F0F0F]">
              {formatTime(dailyTotalMinutes + totalSessionMinutes)} / {formatTime(dailyBudget)}
            </Text>
          </View>

          <View className="bg-gray-200 rounded-full h-2 mb-3">
            <View
              className="bg-[#FF0000] rounded-full h-2"
              style={{ width: `${Math.min(((dailyTotalMinutes + totalSessionMinutes) / dailyBudget) * 100, 100)}%` }}
            />
          </View>

          <View className="flex-row justify-between mb-2">
            <Text className="text-sm text-[#606060]">Current session</Text>
            <Text className="text-sm font-semibold text-[#0F0F0F]">
              {formatTime(totalSessionMinutes)}
            </Text>
          </View>

          <View className="flex-row justify-between">
            <Text className="text-sm text-[#606060]">Daily budget</Text>
            <Text className="text-sm font-semibold text-[#0F0F0F]">
              {formatTime(dailyBudget)}
            </Text>
          </View>
        </View>

        {/* Current Mood */}
        <View className="bg-gray-50 rounded-xl p-4 mb-4">
          <Text className="text-base font-semibold text-[#0F0F0F] mb-3">🎭 Current Mood</Text>
          <View className="flex-row gap-2">
            {['normal', 'calm', 'learn', 'fun'].map((m) => (
              <View
                key={m}
                className={`rounded-full px-4 py-2 ${
                  mood === m ? 'bg-[#FF0000]' : 'bg-gray-200'
                }`}
              >
                <Text className={`text-sm font-medium ${
                  mood === m ? 'text-white' : 'text-[#606060]'
                }`}>
                  {m === 'normal' ? '🎵 Normal' :
                   m === 'calm' ? '🌙 Calm' :
                   m === 'learn' ? '📚 Learn' : '🎮 Fun'}
                </Text>
              </View>
            ))}
          </View>
          <Text className="text-xs text-[#606060] mt-2">
            Change mood via Telegram: /calm, /learn, /fun
          </Text>
        </View>

        {/* Schedule Windows */}
        <View className="bg-gray-50 rounded-xl p-4 mb-4">
          <Text className="text-base font-semibold text-[#0F0F0F] mb-3">📅 Viewing Schedule</Text>
          {scheduleWindows.length > 0 ? (
            scheduleWindows.map((window, i) => (
              <View key={i} className="flex-row justify-between mb-1">
                <Text className="text-sm text-[#606060]">Window {i + 1}</Text>
                <Text className="text-sm font-semibold text-[#0F0F0F]">
                  {window.start} — {window.end}
                </Text>
              </View>
            ))
          ) : (
            <Text className="text-sm text-[#606060]">No schedule set (always allowed)</Text>
          )}
          <Text className="text-xs text-[#606060] mt-2">
            Change via Telegram: /schedule
          </Text>
        </View>

        {/* Country Whitelist */}
        <View className="bg-gray-50 rounded-xl p-4 mb-4">
          <Text className="text-base font-semibold text-[#0F0F0F] mb-3">🌍 Allowed Countries</Text>
          <View className="flex-row flex-wrap gap-2">
            {countryWhitelist.map((country) => (
              <View key={country} className="bg-gray-200 rounded-full px-3 py-1">
                <Text className="text-sm text-[#0F0F0F]">{country}</Text>
              </View>
            ))}
          </View>
          <Text className="text-xs text-[#606060] mt-2">
            Change via Telegram: /countries
          </Text>
        </View>

        {/* Eye Care Settings */}
        <View className="bg-gray-50 rounded-xl p-4 mb-4">
          <Text className="text-base font-semibold text-[#0F0F0F] mb-3">👁️ Eye Care</Text>

          <View className="flex-row justify-between mb-2">
            <Text className="text-sm text-[#606060]">Dimming starts at</Text>
            <Text className="text-sm font-semibold text-[#0F0F0F]">
              {settings?.dimming_start_min || 30} min
            </Text>
          </View>

          <View className="flex-row justify-between mb-2">
            <Text className="text-sm text-[#606060]">Grayscale at</Text>
            <Text className="text-sm font-semibold text-[#0F0F0F]">
              {settings?.grayscale_start_min || 60} min
            </Text>
          </View>

          <View className="flex-row justify-between">
            <Text className="text-sm text-[#606060]">Break reminder every</Text>
            <Text className="text-sm font-semibold text-[#0F0F0F]">
              {settings?.break_interval_min || 20} min
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View className="bg-gray-50 rounded-xl p-4 mb-8">
          <Text className="text-base font-semibold text-[#0F0F0F] mb-3">⚡ Quick Actions</Text>

          <Pressable
            onPress={() => {
              resetTimer();
            }}
            className="bg-white border border-gray-200 rounded-lg px-4 py-3 mb-2 active:bg-gray-100"
          >
            <Text className="text-sm text-[#0F0F0F]">🔄 Reset Screen Time Timer</Text>
            <Text className="text-xs text-[#606060]">Clear dimming and grayscale</Text>
          </Pressable>

          <View className="bg-white border border-gray-200 rounded-lg px-4 py-3 mb-2">
            <Text className="text-sm text-[#606060]">📱 Manage via Telegram Bot</Text>
            <Text className="text-xs text-[#606060] mt-1">
              Add videos, block content, change schedule, and more — all through Telegram.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
