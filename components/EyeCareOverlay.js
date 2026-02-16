import { View } from 'react-native';
import { useTimerStore } from '../stores/timerStore';

export default function EyeCareOverlay() {
  const overlayOpacity = useTimerStore((s) => s.overlayOpacity);
  const eyeCareState = useTimerStore((s) => s.eyeCareState);

  if (eyeCareState === 'NORMAL' || overlayOpacity <= 0) return null;

  return (
    <View
      pointerEvents="none"
      className="absolute top-0 left-0 right-0 bottom-0"
      style={{
        backgroundColor: `rgba(0,0,0,${overlayOpacity})`,
        zIndex: 999,
      }}
    />
  );
}
