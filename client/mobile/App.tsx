import { useEffect, useState, type ComponentType } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import TodoScreen from './src/modules/todo/TodoScreen';
import AlarmScreen from './src/modules/alarm/AlarmScreen';
import CalculatorScreen from './src/modules/calculator/CalculatorScreen';
import MoneyScreen from './src/modules/money/MoneyScreen';
import KhataScreen from './src/modules/lenden/KhataScreen';
import TabBar, { type TabItem } from './src/components/TabBar';
import AlarmRinger from './src/modules/alarm/components/AlarmRinger';
import { AuthProvider, useAuth } from './src/modules/auth/AuthProvider';
import AccountModal from './src/modules/auth/components/AccountModal';
import AuthScreen from './src/modules/auth/AuthScreen';
import { initNotifications } from './src/services/notifications';
import { useFinanceLedger, type FinanceLedger } from './src/hooks/useFinanceLedger';
import { colors } from './src/theme';

type TabKey = 'alarm' | 'money' | 'todo' | 'khata' | 'calculator';

// Money and Len Den share one ledger (passed as `finance`); the other screens take no props.
// One union member per key, so checking `tab.key` narrows `tab.Screen`.
type Tab = {
  [K in TabKey]: TabItem<K> & {
    Screen: K extends 'money' | 'khata' ? ComponentType<{ finance: FinanceLedger }> : ComponentType;
  };
}[TabKey];

const TABS: readonly Tab[] = [
  { key: 'alarm', title: 'Alarm', icon: 'alarm', Screen: AlarmScreen },
  { key: 'money', title: 'Money Management', icon: 'wallet', Screen: MoneyScreen },
  { key: 'todo', title: 'Todo List', icon: 'checkbox', Screen: TodoScreen },
  { key: 'khata', title: 'Len Den', icon: 'book', Screen: KhataScreen },
  { key: 'calculator', title: 'Calculator', icon: 'calculator', Screen: CalculatorScreen },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Main />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function Main() {
  const { ready, user } = useAuth();
  const [active, setActive] = useState<TabKey>('todo');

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
    <>
      <StatusBar style="light" />
      {/* Wait for the saved session so data loads from the right account.
          The key remounts every screen (reloading its data) when the account changes. */}
      {ready ? (
        <Screens key={user?.id ?? 'guest'} active={active} onChange={setActive} />
      ) : (
        <View style={styles.root} />
      )}
      <AccountModal />
      <AuthScreen />
    </>
  );
}

interface ScreensProps {
  active: TabKey;
  onChange: (key: TabKey) => void;
}

function Screens({ active, onChange }: ScreensProps) {
  const finance = useFinanceLedger();

  return (
    <>
      <View style={styles.root}>
        {/* All screens stay mounted so their state is kept when switching tabs. */}
        {TABS.map((tab) => (
          <View key={tab.key} style={[styles.screen, tab.key !== active && styles.hidden]}>
            {tab.key === 'money' || tab.key === 'khata' ? <tab.Screen finance={finance} /> : <tab.Screen />}
          </View>
        ))}
      </View>
      <TabBar tabs={TABS} active={active} onChange={onChange} />
      <AlarmRinger />
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  screen: { flex: 1 },
  hidden: { display: 'none' },
});
