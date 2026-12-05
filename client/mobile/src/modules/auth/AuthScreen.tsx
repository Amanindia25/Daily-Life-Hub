import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth, type AuthContextValue } from './AuthProvider';
import AuthTextField from './components/AuthTextField';
import GoogleButton from './components/GoogleButton';
import { colors, radius, type IoniconName } from '../../theme';

type Mode = 'signin' | 'signup';

const HERO_GRADIENT = ['#24145F', '#4B3BC9', '#7B68F0'] as const;
const PRIMARY_GRADIENT = ['#7B68F0', '#5B45E0'] as const;

const COPY: Record<Mode, { title: string; subtitle: string; google: string; submit: string; switchText: string; switchAction: string }> = {
  signin: {
    title: 'Welcome back',
    subtitle: 'Sign in to sync your todos, alarms, money and Len Den on every device.',
    google: 'Sign in with Google',
    submit: 'Sign in',
    switchText: "Don't have an account?",
    switchAction: 'Create one',
  },
  signup: {
    title: 'Create your account',
    subtitle: 'Back up everything you track and pick up right where you left off.',
    google: 'Continue with Google',
    submit: 'Create account',
    switchText: 'Already have an account?',
    switchAction: 'Sign in',
  },
};

const FEATURES: { icon: IoniconName; label: string }[] = [
  { icon: 'cloud-done-outline', label: 'Cloud backup' },
  { icon: 'phone-portrait-outline', label: 'Any device' },
  { icon: 'lock-closed-outline', label: 'Private' },
];

const tap = () => Haptics.selectionAsync().catch(() => {});

/** 0-4: length, upper+lower case, digit, symbol. */
function passwordScore(password: string): number {
  if (!password) return 0;
  return [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
}
const STRENGTH = [
  { label: 'Too short', color: colors.danger },
  { label: 'Weak', color: colors.danger },
  { label: 'Fair', color: colors.warning },
  { label: 'Good', color: '#00A8E8' },
  { label: 'Strong', color: colors.success },
];

/**
 * Full-screen sign in / sign up for guests, with Google sign-in and a
 * "Continue as guest" way out: an account is always optional.
 */
export default function AuthScreen() {
  const { accountOpen, closeAccount, user, canSignIn, signIn, signUp, signInWithGoogle } = useAuth();
  const visible = accountOpen && !user;

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={closeAccount} statusBarTranslucent navigationBarTranslucent>
      {visible && <AuthContent canSignIn={canSignIn} onClose={closeAccount} signIn={signIn} signUp={signUp} signInWithGoogle={signInWithGoogle} />}
    </Modal>
  );
}

type AuthContentProps = Pick<AuthContextValue, 'canSignIn' | 'signIn' | 'signUp' | 'signInWithGoogle'> & {
  onClose: () => void;
};

function AuthContent({ canSignIn, onClose, signIn, signUp, signInWithGoogle }: AuthContentProps) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const [segmentWidth, setSegmentWidth] = useState(0);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  // Animations: hero fades in, the card slides up, the segment indicator slides.
  const [intro] = useState(() => new Animated.Value(0));
  const [segment] = useState(() => new Animated.Value(0));
  const [float] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(intro, { toValue: 1, damping: 18, stiffness: 120, useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [intro, float]);

  const switchMode = (next: Mode) => {
    if (next === mode || busy) return;
    tap();
    setMode(next);
    setError('');
    Animated.spring(segment, { toValue: next === 'signup' ? 1 : 0, damping: 20, stiffness: 220, useNativeDriver: true }).start();
  };

  const copy = COPY[mode];
  const score = passwordScore(password);
  const strength = STRENGTH[password.length < 8 ? 0 : score];

  const submit = async () => {
    if (busy) return;
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setBusy('email');
    setError('');
    try {
      if (mode === 'signup') await signUp(name, email, password);
      else await signIn(email, password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      setError((e instanceof Error && e.message) || 'Something went wrong. Please try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setBusy(null);
    }
  };

  const google = async () => {
    if (busy) return;
    tap();
    setBusy('google');
    setError('');
    try {
      if (await signInWithGoogle()) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    } catch (e) {
      setError((e instanceof Error && e.message) || 'Google sign-in failed. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const continueAsGuest = () => {
    if (busy) return;
    tap();
    onClose();
  };

  const heroStyle = {
    opacity: intro,
    transform: [{ translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }],
  };
  const cardStyle = {
    opacity: intro,
    transform: [{ translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }],
  };
  const orbA = { transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, 18] }) }] };
  const orbB = { transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }] };
  const indicatorWidth = Math.max(0, (segmentWidth - 8) / 2);
  const indicatorStyle = {
    width: indicatorWidth,
    transform: [{ translateX: segment.interpolate({ inputRange: [0, 1], outputRange: [0, indicatorWidth] }) }],
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <LinearGradient colors={HERO_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Animated.View style={[styles.orb, styles.orbLarge, orbA]} />
      <Animated.View style={[styles.orb, styles.orbSmall, orbB]} />
      <Animated.View style={[styles.orb, styles.orbTiny, orbA]} />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Hero */}
          <Animated.View style={[styles.hero, { paddingTop: insets.top + 12 }, heroStyle]}>
            <View style={styles.topBar}>
              <View style={styles.brand}>
                <View style={styles.brandIcon}>
                  <Ionicons name="sparkles" size={16} color={colors.white} />
                </View>
                <Text style={styles.brandText}>Daily Life Hub</Text>
              </View>
              <Pressable onPress={continueAsGuest} style={styles.skip} hitSlop={8} accessibilityRole="button" accessibilityLabel="Skip and continue as guest">
                <Text style={styles.skipText}>Skip</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.white} />
              </Pressable>
            </View>

            <Text style={styles.title}>{copy.title}</Text>
            <Text style={styles.subtitle}>{copy.subtitle}</Text>

            <View style={styles.features}>
              {FEATURES.map((f) => (
                <View key={f.label} style={styles.feature}>
                  <Ionicons name={f.icon} size={14} color={colors.white} />
                  <Text style={styles.featureText}>{f.label}</Text>
                </View>
              ))}
            </View>
          </Animated.View>

          {/* Card */}
          <Animated.View style={[styles.card, { paddingBottom: insets.bottom + 20 }, cardStyle]}>
            <View style={styles.cardInner}>
              {canSignIn ? (
                <>
                  <View style={styles.segment} onLayout={(e) => setSegmentWidth(e.nativeEvent.layout.width)}>
                    {segmentWidth > 0 && <Animated.View style={[styles.segmentIndicator, indicatorStyle]} />}
                    {([
                      { key: 'signin', label: 'Sign in' },
                      { key: 'signup', label: 'Sign up' },
                    ] as const).map((item) => (
                      <Pressable
                        key={item.key}
                        onPress={() => switchMode(item.key)}
                        style={styles.segmentButton}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: mode === item.key }}
                      >
                        <Text style={[styles.segmentText, mode === item.key && styles.segmentTextActive]}>{item.label}</Text>
                      </Pressable>
                    ))}
                  </View>

                  <GoogleButton label={copy.google} onPress={google} loading={busy === 'google'} disabled={!!busy} />

                  <View style={styles.divider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>or with email</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  {mode === 'signup' && (
                    <AuthTextField
                      label="Full name"
                      icon="person-outline"
                      value={name}
                      onChangeText={setName}
                      placeholder="Your name (optional)"
                      autoComplete="name"
                      textContentType="name"
                      returnKeyType="next"
                      onSubmitEditing={() => emailRef.current?.focus()}
                      submitBehavior="submit"
                    />
                  )}
                  <AuthTextField
                    ref={emailRef}
                    label="Email"
                    icon="mail-outline"
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    autoCapitalize="none"
                    autoComplete="email"
                    textContentType="emailAddress"
                    keyboardType="email-address"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    submitBehavior="submit"
                  />
                  <AuthTextField
                    ref={passwordRef}
                    label="Password"
                    icon="lock-closed-outline"
                    secure
                    value={password}
                    onChangeText={setPassword}
                    placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
                    autoCapitalize="none"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    textContentType={mode === 'signup' ? 'newPassword' : 'password'}
                    returnKeyType="go"
                    onSubmitEditing={submit}
                  />

                  {mode === 'signup' && password.length > 0 && (
                    <View style={styles.strength}>
                      <View style={styles.strengthBars}>
                        {[1, 2, 3, 4].map((i) => (
                          <View
                            key={i}
                            style={[styles.strengthBar, i <= (password.length < 8 ? 1 : score) && { backgroundColor: strength.color }]}
                          />
                        ))}
                      </View>
                      <Text style={[styles.strengthText, { color: strength.color }]}>{strength.label}</Text>
                    </View>
                  )}

                  {mode === 'signup' && (
                    <View style={styles.hint}>
                      <Ionicons name="swap-horizontal" size={16} color={colors.primary} />
                      <Text style={styles.hintText}>Everything already on this phone is copied into your new account.</Text>
                    </View>
                  )}

                  {!!error && (
                    <View style={styles.error} accessibilityLiveRegion="polite">
                      <Ionicons name="alert-circle" size={18} color={colors.danger} />
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  )}

                  <Pressable onPress={submit} disabled={!!busy} accessibilityRole="button" style={({ pressed }) => [styles.primaryWrap, pressed && styles.pressed]}>
                    <LinearGradient colors={PRIMARY_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.primary, !!busy && styles.disabled]}>
                      {busy === 'email' ? (
                        <ActivityIndicator color={colors.white} />
                      ) : (
                        <>
                          <Text style={styles.primaryText}>{copy.submit}</Text>
                          <Ionicons name="arrow-forward" size={20} color={colors.white} />
                        </>
                      )}
                    </LinearGradient>
                  </Pressable>

                  <View style={styles.switchRow}>
                    <Text style={styles.switchText}>{copy.switchText} </Text>
                    <Pressable onPress={() => switchMode(mode === 'signin' ? 'signup' : 'signin')} hitSlop={8}>
                      <Text style={styles.switchAction}>{copy.switchAction}</Text>
                    </Pressable>
                  </View>
                </>
              ) : (
                <View style={styles.offline}>
                  <Ionicons name="cloud-offline-outline" size={28} color={colors.primary} />
                  <Text style={styles.offlineTitle}>Accounts aren&apos;t available in this build</Text>
                  <Text style={styles.offlineText}>
                    The app isn&apos;t connected to a server (EXPO_PUBLIC_API_URL is not set). You can keep using everything as a guest.
                  </Text>
                </View>
              )}

              <Pressable onPress={continueAsGuest} style={({ pressed }) => [styles.guest, pressed && styles.guestPressed]} accessibilityRole="button">
                <View style={styles.guestIcon}>
                  <Ionicons name="person-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.guestTexts}>
                  <Text style={styles.guestTitle}>Continue as guest</Text>
                  <Text style={styles.guestSub}>No account needed. Your data stays on this phone.</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HERO_GRADIENT[0] },
  flex: { flex: 1 },
  scroll: { flexGrow: 1 },

  orb: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.09)' },
  orbLarge: { width: 280, height: 280, top: -90, right: -90 },
  orbSmall: { width: 150, height: 150, top: 170, left: -60, backgroundColor: 'rgba(162,155,254,0.22)' },
  orbTiny: { width: 70, height: 70, top: 120, right: 40, backgroundColor: 'rgba(255,255,255,0.07)' },

  hero: { paddingHorizontal: 24, paddingBottom: 30, width: '100%', maxWidth: 560, alignSelf: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 34 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  brandText: { color: colors.white, fontSize: 15, fontWeight: '800', letterSpacing: 0.3 },
  skip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  skipText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  title: { color: colors.white, fontSize: 34, fontWeight: '800', letterSpacing: -0.8, lineHeight: 40 },
  subtitle: { color: 'rgba(255,255,255,0.78)', fontSize: 15, lineHeight: 22, marginTop: 10, maxWidth: 360 },
  features: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 20 },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  featureText: { color: colors.white, fontSize: 12, fontWeight: '700' },

  card: {
    flexGrow: 1,
    backgroundColor: colors.card,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingTop: 26,
    paddingHorizontal: 22,
    shadowColor: '#120A3A',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 16,
  },
  cardInner: { width: '100%', maxWidth: 520, alignSelf: 'center', gap: 16 },

  segment: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: radius.pill, padding: 4 },
  segmentIndicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    shadowColor: '#4B3BC9',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 3,
  },
  segmentButton: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
  segmentText: { color: colors.textMuted, fontSize: 15, fontWeight: '700' },
  segmentTextActive: { color: colors.primaryDark },

  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },

  strength: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: -6 },
  strengthBars: { flex: 1, flexDirection: 'row', gap: 6 },
  strengthBar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.border },
  strengthText: { fontSize: 12, fontWeight: '700', minWidth: 62, textAlign: 'right' },

  hint: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 12 },
  hintText: { flex: 1, color: colors.primaryDark, fontSize: 13, lineHeight: 18, fontWeight: '600' },

  error: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: 12 },
  errorText: { flex: 1, color: colors.danger, fontSize: 13, fontWeight: '700', lineHeight: 18 },

  primaryWrap: {
    borderRadius: radius.lg,
    shadowColor: '#5B45E0',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 8,
  },
  primary: { minHeight: 58, borderRadius: radius.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryText: { color: colors.white, fontSize: 17, fontWeight: '800', letterSpacing: 0.2 },
  pressed: { transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.75 },

  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  switchText: { color: colors.textMuted, fontSize: 14 },
  switchAction: { color: colors.primary, fontSize: 14, fontWeight: '800' },

  offline: { alignItems: 'center', gap: 8, paddingVertical: 12 },
  offlineTitle: { fontSize: 17, fontWeight: '800', color: colors.text, textAlign: 'center' },
  offlineText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },

  guest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  guestPressed: { backgroundColor: colors.background },
  guestIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  guestTexts: { flex: 1 },
  guestTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  guestSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
