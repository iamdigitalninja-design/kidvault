import { View, Text, TextInput, Pressable, Modal } from 'react-native';
import { useState } from 'react';
import { useAppStore } from '../stores/appStore';

export default function PinGate({ visible, onSuccess, onCancel }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const settings = useAppStore((s) => s.settings);

  // Read PIN from settings (fetched from server), fallback to '1234'
  const correctPin = String(settings?.parent_pin ?? '1234').replace(/"/g, '')

  const handleSubmit = () => {
    if (pin === correctPin) {
      setPin('');
      setError(false);
      onSuccess();
    } else {
      setError(true);
      setPin('');
    }
  };

  const handleDigit = (digit) => {
    if (pin.length < 4) {
      const newPin = pin + digit;
      setPin(newPin);
      if (newPin.length === 4) {
        // Auto-submit when 4 digits entered
        setTimeout(() => {
          if (newPin === correctPin) {
            setPin('');
            setError(false);
            onSuccess();
          } else {
            setError(true);
            setPin('');
          }
        }, 200);
      }
    }
  };

  const handleDelete = () => {
    setPin(pin.slice(0, -1));
    setError(false);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 bg-black/80 items-center justify-center">
        <View className="bg-white rounded-2xl p-8 mx-8 items-center w-80">
          <Text className="text-xl font-bold text-[#0F0F0F] mb-2">Parent Access</Text>
          <Text className="text-sm text-[#606060] mb-6">Enter 4-digit PIN</Text>

          {/* PIN dots */}
          <View className="flex-row mb-6 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <View
                key={i}
                className={`w-4 h-4 rounded-full ${
                  i < pin.length ? 'bg-[#FF0000]' : 'bg-gray-300'
                } ${error ? 'bg-red-400' : ''}`}
              />
            ))}
          </View>

          {error && (
            <Text className="text-red-500 text-sm mb-4">Incorrect PIN</Text>
          )}

          {/* Number pad */}
          <View className="gap-3">
            {[[1, 2, 3], [4, 5, 6], [7, 8, 9], [null, 0, 'del']].map((row, ri) => (
              <View key={ri} className="flex-row gap-3">
                {row.map((digit, ci) => {
                  if (digit === null) {
                    return <View key={ci} className="w-16 h-12" />;
                  }
                  return (
                    <Pressable
                      key={ci}
                      onPress={() => digit === 'del' ? handleDelete() : handleDigit(String(digit))}
                      className="w-16 h-12 items-center justify-center rounded-lg bg-gray-100 active:bg-gray-200"
                    >
                      <Text className="text-xl font-semibold text-[#0F0F0F]">
                        {digit === 'del' ? '⌫' : digit}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          <Pressable onPress={onCancel} className="mt-6">
            <Text className="text-[#606060] text-sm">Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
