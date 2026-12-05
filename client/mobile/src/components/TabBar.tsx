import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { colors, type IoniconBaseName } from '../theme';

/** One tab. icon is an Ionicons base name; the `-outline` variant is shown when not focused. */
export interface TabItem<K extends string = string> {
  key: K;
  title: string;
  icon: IoniconBaseName;
}

export interface TabBarProps<K extends string = string> {
  tabs: readonly TabItem<K>[];
  active: K;
  onChange: (key: K) => void;
}

/** Bottom tab bar. tabs: [{ key, title, icon }] where icon is an Ionicons base name. */
export default function TabBar<K extends string = string>({ tabs, active, onChange }: TabBarProps<K>) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {tabs.map((tab) => {
        const focused = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            onPress={() => {
              if (!focused) Haptics.selectionAsync();
              onChange(tab.key);
            }}
            style={styles.tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.title}
          >
            <View style={[styles.pill, focused && styles.pillActive]}>
              <Ionicons
                name={focused ? tab.icon : `${tab.icon}-outline`}
                size={22}
                color={focused ? colors.primary : colors.textMuted}
              />
            </View>
            <Text style={[styles.label, focused && styles.labelActive]}>{tab.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    paddingTop: 8,
    shadowColor: '#4B3BC9',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 12,
  },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  pill: { paddingHorizontal: 18, paddingVertical: 4, borderRadius: 16 },
  pillActive: { backgroundColor: colors.primarySoft },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  labelActive: { color: colors.primary, fontWeight: '700' },
});
