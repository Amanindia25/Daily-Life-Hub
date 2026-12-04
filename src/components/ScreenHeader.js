import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gradient, radius } from '../theme';

export const MAX_CONTENT_WIDTH = 640;

/** Gradient header shared by every tab. Extra content (stats etc.) goes in children. */
export default function ScreenHeader({ overline, title, children }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 600;

  return (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, { paddingTop: insets.top + 14 }]}
    >
      <View style={[styles.inner, { paddingHorizontal: isWide ? 24 : 16 }]}>
        {!!overline && <Text style={styles.overline}>{overline}</Text>}
        <Text style={[styles.title, isWide && { fontSize: 30 }]}>{title}</Text>
        {children}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: 22, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl },
  inner: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  overline: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '600' },
  title: { color: '#FFFFFF', fontSize: 25, fontWeight: '800', marginTop: 2 },
});
