import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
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
import { BrandMark } from '../src/components/BrandMark';
import { Button, Card, PressableScale, Text } from '../src/components/ui';
import { haptic } from '../src/haptics';
import { useTheme } from '../src/hooks';
import { useStore } from '../src/store';
import { fonts, radius, space, type ThemeColors } from '../src/theme';
import { isValidMobile } from '../src/validation';

export default function Onboarding() {
  const register = useStore((state) => state.register);
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [adult, setAdult] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ mobile: false, password: false });

  const mobileError =
    touched.mobile && !isValidMobile(mobile)
      ? 'Enter an 11-digit PH mobile starting with 09'
      : null;
  const passwordError =
    touched.password && password.length < 8
      ? 'Use at least 8 characters'
      : null;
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
          <View style={styles.hero}>
            <View style={styles.brandRow}>
              <BrandMark
                size={32}
                color={colors.text}
                accent={colors.accent}
              />
              <Text variant="title" style={styles.wordmark}>
                SulitSpin
              </Text>
            </View>
            <Text variant="display" style={styles.headline}>
              Five Philippine peso tables in one pocket parlor
            </Text>
            <Text variant="body" style={styles.subhead}>
              Wheel, slots, perya color, crash, and coin flip. Starts with a ₱100 local balance.
            </Text>
          </View>

          <Card style={styles.form}>
            <Text variant="heading">Create player profile</Text>

            <View style={styles.field}>
              <Text variant="label" style={styles.fieldLabel}>
                Mobile number
              </Text>
              <TextInput
                accessibilityLabel="Mobile number"
                value={mobile}
                onChangeText={setMobile}
                onBlur={() =>
                  setTouched((current) => ({ ...current, mobile: true }))
                }
                placeholder="09171234567"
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
              <View
                style={[styles.passwordRow, passwordError && styles.inputError]}
              >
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
                  accessibilityLabel={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                  hitSlop={10}
                  onPress={() => setShowPassword((shown) => !shown)}
                >
                  <MaterialCommunityIcons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={colors.muted}
                  />
                </Pressable>
              </View>
              {passwordError ? (
                <Text variant="caption" style={styles.error}>
                  {passwordError}
                </Text>
              ) : null}
            </View>

            <PressableScale
              scaleTo={0.99}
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
                {adult ? (
                  <MaterialCommunityIcons
                    name="check"
                    size={14}
                    color={colors.actionText}
                  />
                ) : null}
              </View>
              <Text variant="caption" style={styles.checkLabel}>
                I confirm I am 18 or older
              </Text>
            </PressableScale>

            <Button
              title="Start with ₱100"
              onPress={submit}
              disabled={!valid}
            />
          </Card>

          <Text variant="caption" style={styles.footnote}>
            Offline peso wallet · GCash, Maya, and InstaPay demo channels
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.ink },
    content: {
      paddingHorizontal: space.xl,
      paddingTop: space.xxl,
      paddingBottom: space.section,
      gap: space.xxl,
    },
    hero: { gap: space.md },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    wordmark: { color: colors.text },
    headline: {
      color: colors.text,
      fontSize: 32,
      lineHeight: 38,
      letterSpacing: -0.6,
    },
    subhead: {
      color: colors.secondary,
    },
    form: { gap: space.lg, padding: space.xl },
    field: { gap: space.sm },
    fieldLabel: { color: colors.secondary },
    input: {
      minHeight: 48,
      backgroundColor: colors.elevated,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
      color: colors.text,
      fontFamily: fonts.body,
      fontSize: 15,
      paddingHorizontal: space.md,
      paddingVertical: space.md,
    },
    inputError: { borderColor: colors.negative },
    passwordRow: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.elevated,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
      paddingRight: space.md,
    },
    passwordInput: {
      flex: 1,
      color: colors.text,
      fontFamily: fonts.body,
      fontSize: 15,
      paddingHorizontal: space.md,
      paddingVertical: space.md,
    },
    error: { color: colors.negative },
    checkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.xs,
    },
    checkbox: {
      width: 20,
      height: 20,
      borderRadius: radius.xs,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
      backgroundColor: colors.elevated,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxOn: {
      backgroundColor: colors.actionBg,
      borderColor: colors.actionBg,
    },
    checkLabel: { flex: 1, color: colors.secondary },
    footnote: { color: colors.muted, textAlign: 'center' },
  });
