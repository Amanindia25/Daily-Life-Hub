import { Alert, Image, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../AuthProvider';
import { colors, radius } from '../../../theme';

/** Bottom sheet for a signed-in user: profile + sign out. Guests get AuthScreen instead. */
export default function AccountModal() {
  const insets = useSafeAreaInsets();
  const { accountOpen, closeAccount, user, signOut } = useAuth();

  const confirmSignOut = () => {
    const run = () => {
      signOut();
      closeAccount();
    };
    const message = 'Your account data stays saved. You will see this device\'s guest data again.';
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`Sign out?\n\n${message}`)) run();
      return;
    }
    Alert.alert('Sign out?', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <Modal visible={accountOpen && !!user} transparent animationType="slide" onRequestClose={closeAccount} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.flex}>
        <Pressable style={styles.backdrop} onPress={closeAccount} />
        {user && (
          <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
            <View style={styles.handle} />
            <Text style={styles.heading}>Your account</Text>
            <View style={styles.profile}>
              {user.photo ? (
                <Image source={{ uri: user.photo }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Text style={styles.avatarText}>{(user.name || user.email).charAt(0).toUpperCase()}</Text>
                </View>
              )}
              <View style={styles.profileText}>
                {!!user.name && <Text style={styles.name}>{user.name}</Text>}
                <Text style={styles.email}>{user.email}</Text>
              </View>
            </View>
            <View style={styles.note}>
              <Ionicons name="cloud-done-outline" size={18} color={colors.success} />
              <Text style={styles.noteText}>Your data is backed up to your account and available on any device you sign in on.</Text>
            </View>
            <View style={styles.buttons}>
              <Pressable style={[styles.button, styles.cancel]} onPress={closeAccount}>
                <Text style={styles.cancelText}>Close</Text>
              </Pressable>
              <Pressable style={[styles.button, styles.danger]} onPress={confirmSignOut}>
                <Text style={styles.dangerText}>Sign out</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(20,16,50,0.45)' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 14,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center' },
  heading: { fontSize: 20, fontWeight: '800', color: colors.text },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 54, height: 54, borderRadius: 27 },
  avatarFallback: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 22, fontWeight: '800' },
  profileText: { flex: 1 },
  name: { fontSize: 17, fontWeight: '800', color: colors.text },
  email: { fontSize: 14, color: colors.textMuted },
  note: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: colors.successSoft, borderRadius: radius.md, padding: 12 },
  noteText: { flex: 1, color: colors.text, fontSize: 13, lineHeight: 19 },
  buttons: { flexDirection: 'row', gap: 12, paddingTop: 4 },
  button: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
  cancel: { backgroundColor: colors.background },
  cancelText: { color: colors.textMuted, fontWeight: '700', fontSize: 15 },
  danger: { backgroundColor: colors.dangerSoft },
  dangerText: { color: colors.danger, fontWeight: '800', fontSize: 15 },
});
