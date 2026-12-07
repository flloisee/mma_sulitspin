import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ComponentRef } from 'react';
import { useMemo, useRef, useState } from 'react';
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
import { elevation, fonts, radius, space, type ThemeColors } from '../src/theme';
import { isValidMobile } from '../src/validation';

export default function Onboarding() {
  const register = useStore((state) => state.register);
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [adult, setAdult] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<'mobile' | 'password' | null>(null);
  const [touched, setTouched] = useState({ mobile: false, password: false });

  const mobileOk = isValidMobile(mobile);
  const passwordOk = password.length >= 8;
  const mobileError =
    touched.mobile && !mobileOk
      ? 'Enter an 11-digit PH mobile starting with 09'
      : null;
  const passwordError =
    touched.password && !passwordOk ? 'Use at least 8 characters' : null;
  const valid = mobileOk && passwordOk && adult;

  const submit = () => {
    setTouched({ mobile: true, password: true });
    if (valid) {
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
          <View style={styles.heroCard}>
            <LinearGradient
              colors={[colors.stageSurface, colors.stageBg, colors.stageDeep]}
              locations={[0, 0.5, 1]}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.brandRow}>
              <View style={styles.brandBadge}>
                <BrandMark
                  size={24}
                  color={colors.stageMuted}
                  accent={colors.accentBright}
                />
              </View>
              <Text variant="title" style={styles.wordmark}>
                SulitSpin
              </Text>
              <View style={styles.welcomePill}>
                <Text variant="micro" style={styles.welcomePillText}>
                  ₱100 starter
                </Text>
              </View>
            </View>

            <Text variant="display" style={styles.headline}>
              Five peso tables in one pocket parlor
            </Text>
            <Text variant="body" style={styles.subhead}>
              Wheel, slots, perya color, crash, and coin flip — offline with instant local rounds.
            </Text>
          </View>

          <Card style={styles.form}>
            <View style={styles.formHead}>
              <Text variant="heading">Create player profile</Text>
              <Text variant="caption" style={styles.formSub}>
                Stored locally on this device
              </Text>
            </View>

            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text variant="label" style={styles.fieldLabel}>
                  Mobile number
                </Text>
                {mobileOk ? (
                  <View style={styles.validBadge}>
                    <MaterialCommunityIcons
                      name="check-circle"
                      size={14}
                      color={colors.positive}
                    />
                    <Text variant="micro" style={styles.validText}>
                      Valid PH mobile
                    </Text>
                  </View>
                ) : null}
              </View>
              <TextInput
                accessibilityLabel="Mobile number"
                value={mobile}
                onChangeText={(next) => setMobile(next.replace(/[^0-9]/g, ''))}
                onFocus={() => setFocused('mobile')}
                onBlur={() => {
                  setFocused(null);
                  setTouched((current) => ({ ...current, mobile: true }));
                }}
                onSubmitEditing={() => passwordRef.current?.focus()}
                returnKeyType="next"
                placeholder="09171234567"
                placeholderTextColor={colors.muted}
                keyboardType="number-pad"
                maxLength={11}
                autoCorrect={false}
                style={[
                  styles.input,
                  focused === 'mobile' && styles.inputFocused,
                  mobileError && styles.inputError,
                ]}
              />
              {mobileError ? (
                <Text variant="caption" style={styles.error}>
                  {mobileError}
                </Text>
              ) : null}
            </View>

            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text variant="label" style={styles.fieldLabel}>
                  Password
                </Text>
                <Text
                  variant="micro"
                  style={[
                    styles.countHint,
                    passwordOk && { color: colors.positive },
                  ]}
                >
                  {password.length}/8+ chars
                </Text>
              </View>
              <View
                style={[
                  styles.passwordRow,
                  focused === 'password' && styles.inputFocused,
                  passwordError && styles.inputError,
                ]}
              >
                <TextInput
                  ref={passwordRef}
                  accessibilityLabel="Password"
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocused('password')}
                  onBlur={() => {
                    setFocused(null);
                    setTouched((current) => ({ ...current, password: true }));
                  }}
                  onSubmitEditing={submit}
                  returnKeyType="done"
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
                  hitSlop={12}
                  onPress={() => {
                    haptic('selection');
                    setShowPassword((shown) => !shown);
                  }}
                >
                  <MaterialCommunityIcons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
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
              <Text variant="label" style={styles.checkLabel}>
                I confirm I am 18 or older
              </Text>
            </PressableScale>

            <Button
              title="Start with ₱100"
              variant="accent"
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

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.ink },
    content: {
      paddingHorizontal: space.xl,
      paddingTop: space.lg,
      paddingBottom: space.section,
      gap: space.xl,
    },
    heroCard: {
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      borderTopColor: colors.stageHighlight,
      padding: space.xl,
      gap: space.md,
      overflow: 'hidden',
      ...elevation('stage', isDark),
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    brandBadge: {
      width: 38,
      height: 38,
      borderRadius: radius.sm,
      backgroundColor: colors.stageSurface,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    wordmark: { color: colors.stageText, flex: 1 },
    welcomePill: {
      paddingHorizontal: space.md,
      paddingVertical: 5,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      borderWidth: 1,
      borderColor: colors.accentBorder,
    },
    welcomePillText: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
    headline: {
      color: colors.stageText,
      fontSize: 30,
      lineHeight: 35,
      letterSpacing: -0.7,
    },
    subhead: {
      color: colors.stageMuted,
    },
    form: { gap: space.lg, padding: space.xl },
    formHead: { gap: 2 },
    formSub: { color: colors.muted },
    field: { gap: space.sm },
    labelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    fieldLabel: { color: colors.secondary, fontFamily: fonts.ui },
    validBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    validText: { color: colors.positive, fontFamily: fonts.ui },
    countHint: { color: colors.muted, fontVariant: ['tabular-nums'] },
    input: {
      minHeight: 50,
      backgroundColor: colors.elevated,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.hairlineStrong,
      color: colors.text,
      fontFamily: fonts.body,
      fontSize: 15,
      paddingHorizontal: space.md,
      paddingVertical: space.md,
      fontVariant: ['tabular-nums'],
    },
    inputFocused: {
      borderColor: colors.actionBg,
      backgroundColor: colors.surface,
    },
    inputError: { borderColor: colors.negative },
    passwordRow: {
      minHeight: 50,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.elevated,
      borderRadius: radius.md,
      borderWidth: 1.5,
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
      width: 22,
      height: 22,
      borderRadius: radius.xs,
      borderWidth: 1.5,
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
