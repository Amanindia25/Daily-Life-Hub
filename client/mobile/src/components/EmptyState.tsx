import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

export interface EmptyStateProps {
  /** true when todos exist but none match the current filter */
  filtered: boolean;
}

export default function EmptyState({ filtered }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.circle}>
        <Ionicons name={filtered ? 'search-outline' : 'clipboard-outline'} size={40} color={colors.primary} />
      </View>
      <Text style={styles.title}>{filtered ? 'No matching todos' : 'No todos yet'}</Text>
      <Text style={styles.subtitle}>
        {filtered ? 'Try another filter or date.' : 'Type a task above or tap the mic to add one by voice.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24, gap: 8 },
  circle: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
});
