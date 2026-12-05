import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

export interface MicButtonProps {
  listening: boolean;
  onPress: () => void;
  /** diameter in px (default 46) */
  size?: number;
}

// Round microphone button that pulses while listening.
export default function MicButton({ listening, onPress, size = 46 }: MicButtonProps) {
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!listening) {
      pulse.setValue(1);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.18, duration: 550, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 550, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [listening, pulse]);

  return (
    <Animated.View style={{ transform: [{ scale: pulse }] }}>
      <Pressable
        onPress={onPress}
        accessibilityLabel={listening ? 'Stop voice input' : 'Add todo by voice'}
        style={({ pressed }) => [
          styles.button,
          { width: size, height: size, borderRadius: size / 2 },
          listening && styles.listening,
          pressed && { opacity: 0.8 },
        ]}
      >
        <Ionicons name={listening ? 'stop' : 'mic'} size={size * 0.46} color={listening ? colors.white : colors.primary} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  listening: { backgroundColor: colors.danger },
});
