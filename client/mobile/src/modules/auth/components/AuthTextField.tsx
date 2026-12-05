import { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, type IoniconName } from '../../../theme';

export type AuthTextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  icon: IoniconName;
  /** password field with a show/hide toggle */
  secure?: boolean;
  /** style of the wrapper (label + field) */
  style?: StyleProp<ViewStyle>;
};

/** Text field with a leading icon, focus highlight and an optional show/hide password toggle. */
const AuthTextField = forwardRef<TextInputInstance, AuthTextFieldProps>(function AuthTextField(
  { label, icon, secure = false, style, ...inputProps },
  ref
) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  return (
    <View style={style}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, focused && styles.fieldFocused]}>
        <Ionicons name={icon} size={20} color={focused ? colors.primary : colors.textMuted} />
        <TextInput
          ref={ref}
          style={styles.input}
          placeholderTextColor="#A9ABBE"
          secureTextEntry={secure && hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...inputProps}
        />
        {secure && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
    </View>
  );
});

export default AuthTextField;

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 8, marginLeft: 2 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingHorizontal: 16,
    minHeight: 56,
  },
  fieldFocused: { borderColor: colors.primary, backgroundColor: colors.white },
  input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 14 },
});
