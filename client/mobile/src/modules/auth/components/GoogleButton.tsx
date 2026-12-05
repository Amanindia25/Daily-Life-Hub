import { ActivityIndicator, Image, Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '../../../theme';
import googleLogo from '../../../../assets/google-g.png';

export interface GoogleButtonProps {
  label: string;
  onPress: () => void;
  /** shows a spinner instead of the label (and disables the button) */
  loading?: boolean;
  disabled?: boolean;
}

/** White "Continue with Google" button with the four-colour Google mark. */
export default function GoogleButton({ label, onPress, loading = false, disabled = false }: GoogleButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, (disabled || loading) && styles.disabled]}
      android_ripple={{ color: '#ECEAF8' }}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <>
          <Image source={googleLogo} style={styles.logo} />
          <Text style={styles.text}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    minHeight: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  pressed: { backgroundColor: '#F7F6FE' },
  disabled: { opacity: 0.6 },
  logo: { width: 22, height: 22 },
  text: { fontSize: 16, fontWeight: '700', color: colors.text },
});
