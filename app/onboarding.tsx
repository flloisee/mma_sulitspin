import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Text } from '../src/components/ui';
import { haptic } from '../src/haptics';
import { useStore } from '../src/store';
import { colors, radius } from '../src/theme';
import { isValidMobile } from '../src/validation';

export default function Onboarding() {
  const register = useStore((state) => state.register);
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [adult, setAdult] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ mobile: false, password: false });

  const mobileError = touched.mobile && !isValidMobile(mobile) ? 'Enter an 11-digit number starting with 09.' : null;
  const passwordError =
    touched.password && password.length < 8 ? 'Use at least 8 characters.' : null;
  const valid = isValidMobile(mobile) && password.length >= 8 && adult;

  const submit = () => {
    setTouched({ mobile: true, password: true });
    if (isValidMobile(mobile) && password.length >= 8 && adult) {
      haptic('success');
      register(mobile);
      router.replace('/(tabs)');
      return;
    }
    haptic('error');
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brand}>
            <LinearGradient
              colors={[colors.gold, '#C99A35']}
              style={styles.logo}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.logoEmoji}>🎡</Text>
            </LinearGradient>
            <Text variant="display" style={styles.brandName}>
              SulitSpin
            </Text>
            <Text variant="body" style={styles.tagline}>
              Laro nang maliit. Panalo nang sulit.
            </Text>
          </View>

          <Card style={styles.demoCard}>
            <Text variant="label" style={styles.demoTitle}>
              DEMO ONLY
            </Text>
            <Text variant="caption" style={styles.muted}>
              Fake money lang ang lahat dito. Walang totoong deposit, withdrawal,
              o pera. Offline demo para sa kuwento ng Pang-Gamot.
            </Text>
          </Card>

          <Card style={styles.form}>
            <Text variant="heading">Gumawa ng account</Text>

            <View style={styles.field}>
              <Text variant="label" style={styles.fieldLabel}>
                Mobile number
              </Text>
              <TextInput
                accessibilityLabel="Mobile number"
                value={mobile}
                onChangeText={setMobile}
                onBlur={() => setTouched((current) => ({ ...current, mobile: true }))}
                placeholder="0917 123 4567"
                placeholderTextColor={colors.muted}
                keyboardType="number-pad"
                maxLength={11}
                autoCorrect={false}
                style={[styles.input, mobileError && styles.inputError]}
              />
              {mobileError ? (
                <Text variant="caption" style={styles.error}>
                  {mobileError}
                </Text>
              ) : null}
            </View>

            <View style={styles.field}>
              <Text variant="label" style={styles.fieldLabel}>
                Password
              </Text>
              <View style={[styles.passwordRow, passwordError && styles.inputError]}>
                <TextInput
                  accessibilityLabel="Password"
                  value={password}
                  onChangeText={setPassword}
                  onBlur={() =>
                    setTouched((current) => ({ ...current, password: true }))
                  }
                  placeholder="At least 8 characters"
                  placeholderTextColor={colors.muted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.passwordInput}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  hitSlop={10}
                  onPress={() => setShowPassword((shown) => !shown)}
                >
                  <Text style={styles.eye}>{showPassword ? '🙈' : '👁️'}</Text>
                </Pressable>
              </View>
              {passwordError ? (
                <Text variant="caption" style={styles.error}>
                  {passwordError}
                </Text>
              ) : null}
            </View>

            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel="Confirm I am 18 or older"
              accessibilityState={{ checked: adult }}
              onPress={() => {
                haptic('selection');
                setAdult((value) => !value);
              }}
              style={styles.checkRow}
            >
              <View style={[styles.checkbox, adult && styles.checkboxOn]}>
                {adult ? <Text style={styles.checkmark}>✓</Text> : null}
              </View>
              <Text variant="body" style={styles.checkLabel}>
                I confirm I am 18 or older.
              </Text>
            </Pressable>

            <Button
              title="Gumawa ng account · ₱100 bonus"
              onPress={submit}
              disabled={!valid}
            />
            <Text variant="caption" style={styles.fineprint}>
              Password is checked then discarded. Only your mobile number and demo
              balance stay on this device.
            </Text>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { padding: 20, paddingBottom: 40, gap: 16 },
  brand: { alignItems: 'center', gap: 6, marginTop: 18, marginBottom: 6 },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  logoEmoji: { fontSize: 40 },
  brandName: { letterSpacing: 0.5 },
  tagline: { color: colors.muted, textAlign: 'center' },
  demoCard: { borderColor: 'rgba(244,201,93,0.35)', gap: 6 },
  demoTitle: { color: colors.gold, letterSpacing: 2 },
  muted: { color: colors.muted },
  form: { gap: 14 },
  field: { gap: 6 },
  fieldLabel: { color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  input: {
    backgroundColor: colors.elevated,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    color: colors.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  inputError: { borderColor: colors.coral },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.elevated,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    paddingRight: 12,
  },
  passwordInput: {
    flex: 1,
    color: colors.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  eye: { fontSize: 16 },
  error: { color: colors.coral },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  checkmark: { color: colors.ink, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  checkLabel: { flex: 1 },
  fineprint: { color: colors.muted, textAlign: 'center' },
});
