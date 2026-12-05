import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, radius, shadow } from '../../../theme';
import { evaluate, formatNumber, isOperator } from '../utils/calculator';

const KEYS: string[][] = [
  ['AC', '⌫', '%', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['±', '0', '.', '='],
];

// Splits the expression to find the number currently being typed.
const lastNumber = (expr: string): string => expr.match(/−?[0-9.]*$/)?.[0] ?? '';

export interface BasicCalculatorProps {
  /** called with the expression when "=" evaluates one that has an operator */
  onCalculated?: (expression: string) => void;
}

export default function BasicCalculator({ onCalculated }: BasicCalculatorProps) {
  const { width } = useWindowDimensions();
  const [expr, setExpr] = useState('');
  const [history, setHistory] = useState('');
  const [error, setError] = useState('');

  // Key size adapts to screen width (capped for tablets).
  const keySize = Math.min((Math.min(width, 480) - 32 - 3 * 12) / 4, 88);

  const preview = useMemo(() => {
    try {
      const value = evaluate(expr);
      return value === null ? '' : formatNumber(value);
    } catch {
      return '';
    }
  }, [expr]);

  const press = (key: string) => {
    Haptics.selectionAsync();
    setError('');
    if (key === 'AC') {
      setExpr('');
      setHistory('');
      return;
    }
    if (key === '⌫') {
      setExpr((e) => e.slice(0, -1));
      return;
    }
    if (key === '=') {
      try {
        const value = evaluate(expr);
        if (value === null) return;
        // Save to calculator.json unless it's just a bare number.
        if (/[+−×÷%]/.test(expr.replace(/^−/, ''))) onCalculated?.(expr);
        setHistory(`${expr} =`);
        setExpr(formatNumber(value).replace(/^-/, '−'));
      } catch (e) {
        setError(e instanceof Error ? e.message : '');
      }
      return;
    }
    if (key === '±') {
      setExpr((e) => {
        const num = lastNumber(e);
        if (!num || num === '−') return e;
        const head = e.slice(0, e.length - num.length);
        return head + (num.startsWith('−') ? num.slice(1) : `−${num}`);
      });
      return;
    }
    if (isOperator(key)) {
      setExpr((e) => {
        if (e === '' || e === '−') return key === '−' ? '−' : e;
        const last = e[e.length - 1];
        // Allow a negative sign after × ÷ %, otherwise replace the previous operator.
        if (isOperator(last)) {
          if (key === '−' && ['×', '÷', '%'].includes(last)) return e + key;
          const trimmed = isOperator(e[e.length - 2]) ? e.slice(0, -2) : e.slice(0, -1);
          return trimmed + key;
        }
        if (last === '.') return e.slice(0, -1) + key;
        return e + key;
      });
      return;
    }
    if (key === '.') {
      setExpr((e) => {
        const num = lastNumber(e);
        if (num.includes('.')) return e;
        return e + (num === '' || num === '−' ? '0.' : '.');
      });
      return;
    }
    // Digit
    setExpr((e) => {
      const num = lastNumber(e);
      if (num === '0' || num === '−0') return e.slice(0, -1) + key; // no leading zeros
      return e + key;
    });
  };

  const keyStyle = (key: string) => {
    if (key === '=') return [styles.key, styles.equals];
    if (key === 'AC') return [styles.key, styles.clear];
    if (isOperator(key) || key === '⌫') return [styles.key, styles.operator];
    return [styles.key];
  };
  const keyTextStyle = (key: string) => {
    if (key === '=') return [styles.keyText, { color: colors.white }];
    if (key === 'AC') return [styles.keyText, { color: colors.danger }];
    if (isOperator(key)) return [styles.keyText, { color: colors.primary, fontSize: 28 }];
    return [styles.keyText];
  };

  const displayText = expr || '0';

  return (
    <View style={styles.wrap}>
      <View style={styles.display}>
        <Text style={styles.history} numberOfLines={1}>{history}</Text>
        <Text style={styles.expr} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.5}>{displayText}</Text>
        <Text style={[styles.preview, error && { color: colors.danger }]} numberOfLines={1}>
          {error || (preview && preview !== expr.replace(/^−/, '-') ? `= ${preview}` : ' ')}
        </Text>
      </View>

      <View style={styles.pad}>
        {KEYS.map((row) => (
          <View key={row.join('')} style={styles.row}>
            {row.map((key) => (
              <Pressable
                key={key}
                onPress={() => press(key)}
                style={({ pressed }) => [...keyStyle(key), { width: keySize, height: keySize * 0.82 }, pressed && styles.pressed]}
                accessibilityLabel={key === '%' ? 'Modulus' : key}
              >
                {key === '⌫' ? (
                  <Ionicons name="backspace-outline" size={24} color={colors.primary} />
                ) : (
                  <Text style={keyTextStyle(key)}>{key}</Text>
                )}
              </Pressable>
            ))}
          </View>
        ))}
      </View>
      <Text style={styles.footnote}>% gives the remainder (modulus), e.g. 10 % 3 = 1</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16, alignItems: 'center' },
  display: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 20,
    minHeight: 150,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    ...shadow,
  },
  history: { fontSize: 15, color: colors.textMuted, fontWeight: '500' },
  expr: { fontSize: 44, fontWeight: '700', color: colors.text, textAlign: 'right', marginTop: 4 },
  preview: { fontSize: 20, fontWeight: '600', color: colors.primary, marginTop: 4 },
  pad: { gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  key: {
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    shadowOpacity: 0.06,
    elevation: 1,
  },
  operator: { backgroundColor: colors.primarySoft },
  clear: { backgroundColor: colors.dangerSoft },
  equals: { backgroundColor: colors.primary },
  pressed: { transform: [{ scale: 0.94 }], opacity: 0.85 },
  keyText: { fontSize: 24, fontWeight: '700', color: colors.text },
  footnote: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
});
