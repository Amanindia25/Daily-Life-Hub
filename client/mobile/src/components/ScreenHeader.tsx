import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gradient, radius } from '../theme';
import { useAuth } from '../modules/auth/AuthProvider';

export const MAX_CONTENT_WIDTH = 640;

export interface ScreenHeaderProps {
  /** small line above the title */
  overline?: string;
  title: string;
  /** extra content under the title (stats etc.) */
  children?: ReactNode;
}

/**
 * Gradient header shared by every tab. Extra content (stats etc.) goes in
 * children. The top-right button opens the (optional) account sheet.
 */
export default function ScreenHeader({ overline, title, children }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 600;
  const { user, openAccount } = useAuth();

  return (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, { paddingTop: insets.top + 14 }]}
    >
      <View style={[styles.inner, { paddingHorizontal: isWide ? 24 : 16 }]}>
        <View style={styles.topRow}>
          <View style={styles.titles}>
            {!!overline && <Text style={styles.overline}>{overline}</Text>}
            <Text style={[styles.title, isWide && { fontSize: 30 }]}>{title}</Text>
          </View>
          <Pressable
            onPress={openAccount}
            hitSlop={10}
            style={styles.account}
            accessibilityRole="button"
            accessibilityLabel={user ? `Account: ${user.email}` : 'Sign in (optional)'}
          >
            <Ionicons name={user ? 'person-circle' : 'person-circle-outline'} size={30} color="#FFFFFF" />
            {user && <View style={styles.syncedDot} />}
          </Pressable>
        </View>
        {children}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: 22, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl },
  inner: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  titles: { flex: 1 },
  account: { paddingTop: 2 },
  syncedDot: { position: 'absolute', right: 0, bottom: 2, width: 10, height: 10, borderRadius: 5, backgroundColor: '#00B894', borderWidth: 2, borderColor: '#FFFFFF' },
  overline: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '600' },
  title: { color: '#FFFFFF', fontSize: 25, fontWeight: '800', marginTop: 2 },
});
