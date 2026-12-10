import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { loginGoogleUser } from '../../redux/slices/authSlice';
import { getGoogleIdToken } from '../../services/google-auth.service';

export default function LoginScreen() {
  const dispatch = useDispatch();
  const loading = useSelector((state) => state.auth.loading);
  const [startingGoogle, setStartingGoogle] = useState(false);

  const signInWithGoogle = async () => {
    if (loading || startingGoogle) return;
    setStartingGoogle(true);
    try {
      const idToken = await getGoogleIdToken();
      if (idToken) await dispatch(loginGoogleUser(idToken)).unwrap();
    } catch (error) {
      const code = error?.code;
      const message = code === 'GOOGLE_NOT_CONFIGURED'
        ? 'Hãy cấu hình Google Web Client ID cho ứng dụng.'
        : code === 'GOOGLE_NATIVE_MODULE_UNAVAILABLE'
          ? 'Hãy cài development build hoặc APK có tích hợp Google Sign-In.'
          : error?.message || 'Kiểm tra kết nối và cấu hình OAuth rồi thử lại.';
      Alert.alert('Không thể đăng nhập Google', message);
    } finally {
      setStartingGoogle(false);
    }
  };

  const busy = loading || startingGoogle;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={styles.container}>
        <View style={styles.brand}>
          <View style={styles.mark}><Text style={styles.markText}>AI</Text></View>
          <Text style={styles.kicker}>AI MILLIONAIRE</Text>
          <Text style={styles.title}>Sẵn sàng chinh phục{ '\n' }triệu câu hỏi?</Text>
          <Text style={styles.subtitle}>Đăng nhập an toàn bằng tài khoản Google để tiếp tục hành trình của bạn.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Bắt đầu ngay</Text>
          <Text style={styles.cardSubtitle}>Tài khoản sẽ được tạo tự động ở lần đăng nhập Google đầu tiên.</Text>
          <Pressable accessibilityRole="button" disabled={busy} onPress={signInWithGoogle} style={({ pressed }) => [styles.googleButton, pressed && styles.pressed, busy && styles.disabled]}>
            {busy ? <ActivityIndicator color="#176B5B" /> : <>
              <Text style={styles.googleG}>G</Text>
              <Text style={styles.googleText}>TIẾP TỤC VỚI GOOGLE</Text>
            </>}
          </Pressable>
          <Text style={styles.footnote}>Email và mật khẩu không được sử dụng để đăng nhập.</Text>
        </View>
      </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7F4' },
  scrollContent: { flexGrow: 1 },
  container: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 32 },
  brand: { alignItems: 'center', marginBottom: 36 },
  mark: { width: 64, height: 64, borderRadius: 22, backgroundColor: '#176B5B', alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  markText: { color: '#FFFFFF', fontSize: 24, fontWeight: '800', letterSpacing: -1 },
  kicker: { color: '#176B5B', fontSize: 12, fontWeight: '800', letterSpacing: 1.7, marginBottom: 14 },
  title: { color: '#14251F', fontSize: 30, fontWeight: '800', lineHeight: 38, textAlign: 'center' },
  subtitle: { color: '#66736D', fontSize: 15, lineHeight: 23, textAlign: 'center', marginTop: 12, maxWidth: 320 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 24, shadowColor: '#153D31', shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  cardTitle: { color: '#14251F', fontSize: 20, fontWeight: '700' },
  cardSubtitle: { color: '#66736D', fontSize: 13, lineHeight: 20, marginTop: 7 },
  googleButton: { minHeight: 54, borderRadius: 16, borderWidth: 1, borderColor: '#DCE4DE', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 24, paddingHorizontal: 16 },
  googleG: { color: '#4285F4', fontSize: 20, fontWeight: '800', marginRight: 12 },
  googleText: { color: '#25362F', fontSize: 13, fontWeight: '800', letterSpacing: 0.4 },
  pressed: { backgroundColor: '#F3F7F4' },
  disabled: { opacity: 0.65 },
  footnote: { color: '#849089', fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 18 },
});
