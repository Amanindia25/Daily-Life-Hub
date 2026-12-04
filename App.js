import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import TodoScreen from './src/screens/TodoScreen';
import AlarmScreen from './src/screens/AlarmScreen';
import CalculatorScreen from './src/screens/CalculatorScreen';
import MoneyScreen from './src/screens/MoneyScreen';
import KhataScreen from './src/screens/KhataScreen';
import TabBar from './src/components/TabBar';
import AlarmRinger from './src/components/alarm/AlarmRinger';
import { initNotifications } from './src/services/notifications';
import { useFinanceLedger } from './src/hooks/useFinanceLedger';
import { colors } from './src/theme';

const TABS = [
  { key: 'alarm', title: 'Alarm', icon: 'alarm', Screen: AlarmScreen },
  { key: 'money', title: 'Money Management', icon: 'wallet', Screen: MoneyScreen },
  { key: 'todo', title: 'Todo List', icon: 'checkbox', Screen: TodoScreen },
  { key: 'khata', title: 'Len Den', icon: 'book', Screen: KhataScreen },
  { key: 'calculator', title: 'Calculator', icon: 'calculator', Screen: CalculatorScreen },
];

export default function App() {
  const [active, setActive] = useState('todo');
  const finance = useFinanceLedger();

  useEffect(() => {
    initNotifications();
  }, []);

  // Android back button returns to the Todo tab before leaving the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (active !== 'todo') {
        setActive('todo');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [active]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={styles.root}>
        {/* All screens stay mounted so their state is kept when switching tabs. */}
        {TABS.map(({ key, Screen }) => {
          const props = key === 'money' || key === 'khata' ? { finance } : {};
          return (
            <View key={key} style={[styles.screen, key !== active && styles.hidden]}>
              <Screen {...props} />
            </View>
          );
        })}
      </View>
      <TabBar tabs={TABS} active={active} onChange={setActive} />
      <AlarmRinger />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  screen: { flex: 1 },
  hidden: { display: 'none' },
});
