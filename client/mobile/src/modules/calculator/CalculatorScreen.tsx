import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, ToastAndroid, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader, { MAX_CONTENT_WIDTH } from '../../components/ScreenHeader';
import BasicCalculator from './components/BasicCalculator';
import AgeCalculator from './components/AgeCalculator';
import CalculationHistory from './components/CalculationHistory';
import CalculationEditModal from './components/CalculationEditModal';
import { useCalculations } from './hooks/useCalculations';
import { colors, radius, type IoniconBaseName } from '../../theme';
import type { DateKey } from '../../utils/date';
import type { Calculation } from './calculator.types';

type Mode = Calculation['type'];

const MODES: { key: Mode; label: string; icon: IoniconBaseName }[] = [
  { key: 'basic', label: 'Basic', icon: 'calculator' },
  { key: 'age', label: 'Age', icon: 'gift' },
];

export default function CalculatorScreen() {
  const { width } = useWindowDimensions();
  const gutter = width >= 600 ? 24 : 16;
  const [mode, setMode] = useState<Mode>('basic');
  const [editing, setEditing] = useState<Calculation | null>(null);
  const { calculations, addCalculation, updateCalculation, deleteCalculation, clearCalculations } = useCalculations();

  const history = useMemo(() => calculations.filter((c) => c.type === mode), [calculations, mode]);

  const saveAge = (from: DateKey, to: DateKey) => {
    addCalculation({ type: 'age', from, to });
    if (Platform.OS === 'android') ToastAndroid.show('Saved to history', ToastAndroid.SHORT);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader overline={mode === 'basic' ? 'Add · Subtract · Multiply · Divide · Mod' : 'Age between two dates'} title="Calculator 🧮">
        <View style={styles.segment}>
          {MODES.map((m) => {
            const active = m.key === mode;
            return (
              <Pressable key={m.key} onPress={() => setMode(m.key)} style={[styles.segmentBtn, active && styles.segmentActive]}>
                <Ionicons name={active ? m.icon : `${m.icon}-outline`} size={16} color={active ? colors.primary : colors.white} />
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{m.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScreenHeader>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {mode === 'basic' ? (
          <BasicCalculator onCalculated={(expression) => addCalculation({ type: 'basic', expression })} />
        ) : (
          <AgeCalculator onSave={saveAge} />
        )}
        <CalculationHistory
          items={history}
          onEdit={setEditing}
          onDelete={deleteCalculation}
          onClear={() => clearCalculations(mode)}
        />
      </ScrollView>

      <CalculationEditModal item={editing} onClose={() => setEditing(null)} onSave={updateCalculation} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  segment: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.pill, padding: 4, marginTop: 14 },
  segmentBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: radius.pill },
  segmentActive: { backgroundColor: colors.white },
  segmentText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  segmentTextActive: { color: colors.primary },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingTop: 16, paddingBottom: 32, gap: 16 },
});
