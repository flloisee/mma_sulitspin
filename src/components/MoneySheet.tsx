import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { maskMobile, peso } from '../format';
import { haptic } from '../haptics';
import { useTheme } from '../hooks';
import { DURATION, EASE_OUT, SPRING } from '../motion';
import { useStore } from '../store';
import { elevation, fonts, radius, space, type ThemeColors } from '../theme';
import { Button, Chip, PressableScale, Text } from './ui';

interface Receipt {
  amount: number;
  method: string;
  refNo: string;
  at: number;
  balanceAfter: number;
}

function ReceiptView({
  mode,
  receipt,
  mobile,
  colors,
  styles,
}: {
  mode: 'deposit' | 'withdraw';
  receipt: Receipt;
  mobile: string;
  colors: ThemeColors;
  styles: ReturnType<typeof makeStyles>;
}) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0);
  const scale = useSharedValue(reduced ? 1 : 0.94);
  const checkScale = useSharedValue(reduced ? 1 : 0.86);

  useEffect(() => {
    opacity.set(withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }));
    if (!reduced) {
      scale.set(withSpring(1, SPRING.settle));
      checkScale.set(withSpring(1, SPRING.momentum));
    }
  }, [opacity, scale, checkScale, reduced]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  const checkAnim = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.get() }],
  }));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <Animated.View style={[styles.receiptWrap, animStyle]}>
        <Animated.View style={[styles.check, checkAnim]}>
          <MaterialCommunityIcons
            name="check"
            size={30}
            color={colors.positive}
          />
        </Animated.View>
        <Text variant="label" style={styles.muted}>
          {mode === 'deposit' ? 'Cash in recorded' : 'Cash out recorded'}
        </Text>
        <Text variant="hero" style={styles.receiptAmount}>
          {peso(receipt.amount)}
        </Text>
        <View style={styles.receiptCard}>
          <View style={styles.receiptRow}>
            <Text variant="caption" style={styles.muted}>
              Channel
            </Text>
            <Text variant="label">{receipt.method}</Text>
          </View>
          <View style={[styles.receiptRow, styles.receiptDivider]}>
            <Text variant="caption" style={styles.muted}>
              Account
            </Text>
            <Text variant="label" style={styles.tabular}>
              {mobile ? maskMobile(mobile) : 'Local wallet'}
            </Text>
          </View>
          <View style={[styles.receiptRow, styles.receiptDivider]}>
            <Text variant="caption" style={styles.muted}>
              New balance
            </Text>
            <Text variant="label" style={[styles.tabular, styles.receiptBal]}>
              {peso(receipt.balanceAfter)}
            </Text>
          </View>
          <View style={[styles.receiptRow, styles.receiptDivider]}>
            <Text variant="caption" style={styles.muted}>
              Reference no
            </Text>
            <Text variant="label" style={styles.tabular}>
              {receipt.refNo}
            </Text>
          </View>
          <View style={[styles.receiptRow, styles.receiptDivider]}>
            <Text variant="caption" style={styles.muted}>
              Time
            </Text>
            <Text variant="label" style={styles.tabular}>
              {new Date(receipt.at).toLocaleTimeString('en-PH', {
                hour: 'numeric',
                minute: '2-digit',
              })}
            </Text>
          </View>
        </View>
        <Button
          title="Done"
          onPress={() => router.back()}
          style={styles.done}
        />
      </Animated.View>
    </SafeAreaView>
  );
}

export function MoneySheet({ mode }: { mode: 'deposit' | 'withdraw' }) {
  const balance = useStore((state) => state.wallet.balance);
  const mobile = useStore((state) => state.session?.mobile ?? '');
  const deposit = useStore((state) => state.deposit);
  const withdraw = useStore((state) => state.withdraw);
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);

  const methods = useMemo(
    () =>
      [
        { id: 'GCash', sub: 'Instant e-wallet', badge: 'G', color: colors.gcash },
        { id: 'Maya', sub: 'Instant e-wallet', badge: 'M', color: colors.maya },
        { id: 'Bank', sub: 'InstaPay · BDO / BPI', badge: 'B', color: colors.actionBg },
      ] as const,
    [colors],
  );

  const [method, setMethod] = useState<string>('GCash');
  const [amountText, setAmountText] = useState('');
  const [focused, setFocused] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const amount = Number(amountText);
  const whole = Number.isInteger(amount) && amount > 0;
  const exceedsWithdraw = mode === 'withdraw' && whole && amount > balance;
  const valid = whole && !exceedsWithdraw;
  const quick = mode === 'deposit' ? [100, 300, 500, 1000] : [100, 500, 1000];
  const projectedBalance = whole
    ? mode === 'deposit'
      ? balance + amount
      : Math.max(0, balance - amount)
    : null;

  const submit = () => {
    if (!valid) {
      haptic('error');
      setError(
        exceedsWithdraw
          ? 'Amount exceeds available balance'
          : 'Enter a whole peso amount',
      );
      return;
    }
    setError(null);
    setProcessing(true);
    haptic('light');
    timer.current = setTimeout(() => {
      try {
        if (mode === 'deposit') deposit(amount, method);
        else withdraw(amount, method);
        const now = Date.now();
        const refNo = `SS${String(now).slice(-8)}`;
        const balanceAfter = useStore.getState().wallet.balance;
        setReceipt({ amount, method, refNo, at: now, balanceAfter });
        haptic('success');
      } catch {
        haptic('error');
        setError('Transaction could not be completed');
      } finally {
        setProcessing(false);
      }
    }, mode === 'deposit' ? 420 : 520);
  };

  if (receipt !== null) {
    return (
      <ReceiptView
        mode={mode}
        receipt={receipt}
        mobile={mobile}
        colors={colors}
        styles={styles}
      />
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text variant="title">
              {mode === 'deposit' ? 'Cash in' : 'Cash out'}
            </Text>
            <Text variant="caption" style={styles.muted}>
              {mode === 'deposit'
                ? `Current balance ${peso(balance)}`
                : `Available ${peso(balance)}`}
            </Text>
          </View>
          <PressableScale
            scaleTo={0.93}
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={8}
            onPress={() => {
              haptic('selection');
              router.back();
            }}
            style={styles.close}
          >
            <MaterialCommunityIcons name="close" size={18} color={colors.text} />
          </PressableScale>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.field}>
            <Text variant="label" style={styles.label}>
              Channel
            </Text>
            <View style={styles.methodList}>
              {methods.map((item) => {
                const active = method === item.id;
                return (
                  <PressableScale
                    key={item.id}
                    scaleTo={0.985}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      haptic('selection');
                      setMethod(item.id);
                    }}
                    style={[styles.methodCard, active && styles.methodActive]}
                  >
                    <View
                      style={[
                        styles.methodBadge,
                        { backgroundColor: item.color },
                      ]}
                    >
                      <Text
                        variant="label"
                        style={[
                          styles.methodBadgeText,
                          item.id === 'Bank' && { color: colors.actionText },
                        ]}
                      >
                        {item.badge}
                      </Text>
                    </View>
                    <View style={styles.methodCopy}>
                      <Text variant="heading">{item.id}</Text>
                      <Text variant="caption" style={styles.muted}>
                        {item.sub}
                      </Text>
                    </View>
                    <View
                      style={[styles.radio, active && styles.radioActive]}
                    >
                      {active ? (
                        <MaterialCommunityIcons
                          name="check"
                          size={13}
                          color={colors.actionText}
                        />
                      ) : null}
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <View style={styles.amountHead}>
              <Text variant="label" style={styles.label}>
                Amount
              </Text>
              {projectedBalance !== null && !exceedsWithdraw ? (
                <Text variant="caption" style={styles.previewText}>
                  After: {peso(projectedBalance)}
                </Text>
              ) : exceedsWithdraw ? (
                <Text variant="caption" style={styles.error}>
                  Exceeds {peso(balance)}
                </Text>
              ) : null}
            </View>
            <View
              style={[
                styles.amountRow,
                focused && styles.amountFocused,
                exceedsWithdraw && styles.amountError,
              ]}
            >
              <Text variant="display" style={styles.currency}>
                ₱
              </Text>
              <TextInput
                accessibilityLabel="Amount in pesos"
                value={amountText}
                onChangeText={(next) => {
                  setError(null);
                  setAmountText(next.replace(/[^0-9]/g, ''));
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="0"
                placeholderTextColor={colors.muted}
                keyboardType="number-pad"
                maxLength={7}
                style={styles.amountInput}
              />
            </View>
          </View>

          <View style={styles.quick}>
            {quick.map((value) => (
              <Chip
                key={value}
                label={peso(value)}
                active={amountText === String(value)}
                onPress={() => {
                  haptic('selection');
                  setError(null);
                  setAmountText(String(value));
                }}
                style={styles.quickChip}
              />
            ))}
            {mode === 'withdraw' && balance > 0 ? (
              <Chip
                label="Max"
                active={amountText === String(balance)}
                onPress={() => {
                  haptic('selection');
                  setError(null);
                  setAmountText(String(balance));
                }}
                style={styles.quickChip}
              />
            ) : null}
          </View>

          {error ? (
            <Text variant="caption" style={styles.error}>
              {error}
            </Text>
          ) : null}

          <Button
            title={
              processing
                ? 'Processing…'
                : mode === 'deposit'
                  ? `Cash in${whole ? ` ${peso(amount)}` : ''} via ${method}`
                  : `Cash out${whole ? ` ${peso(amount)}` : ''} to ${method}`
            }
            variant={mode === 'deposit' ? 'primary' : 'accent'}
            onPress={submit}
            loading={processing}
            disabled={processing}
          />
          <Text variant="caption" style={styles.footerNote}>
            Offline wallet simulation · No real money transfer occurs
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.ink },
    flex: { flex: 1 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: space.xl,
      paddingVertical: space.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
      backgroundColor: colors.ink,
    },
    headerCopy: { gap: 2 },
    close: {
      width: 36,
      height: 36,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    content: {
      paddingHorizontal: space.xl,
      paddingTop: space.lg,
      paddingBottom: space.section,
      gap: space.xl,
    },
    muted: { color: colors.muted, fontVariant: ['tabular-nums'] },
    tabular: { fontVariant: ['tabular-nums'] },
    field: { gap: space.sm },
    label: { color: colors.secondary, fontFamily: fonts.ui },
    methodList: { gap: space.sm },
    methodCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      padding: space.md,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.hairline,
      ...elevation('card', isDark),
    },
    methodActive: {
      borderColor: colors.actionBg,
      backgroundColor: colors.elevated,
    },
    methodBadge: {
      width: 38,
      height: 38,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    methodBadgeText: {
      color: '#FFFFFF',
      fontFamily: fonts.uiBold,
      fontSize: 15,
    },
    methodCopy: { flex: 1, gap: 2 },
    radio: {
      width: 22,
      height: 22,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: colors.hairlineStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioActive: {
      backgroundColor: colors.actionBg,
      borderColor: colors.actionBg,
    },
    amountHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    previewText: {
      color: colors.positive,
      fontFamily: fonts.ui,
      fontVariant: ['tabular-nums'],
    },
    amountRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.hairlineStrong,
      paddingHorizontal: space.lg,
      gap: space.sm,
    },
    amountFocused: {
      borderColor: colors.actionBg,
    },
    amountError: {
      borderColor: colors.negative,
    },
    currency: { color: colors.muted, fontSize: 26 },
    amountInput: {
      flex: 1,
      color: colors.text,
      fontFamily: fonts.display,
      fontSize: 34,
      letterSpacing: -0.6,
      paddingVertical: space.md,
      fontVariant: ['tabular-nums'],
    },
    quick: { flexDirection: 'row', gap: space.sm },
    quickChip: { flex: 1 },
    error: { color: colors.negative, fontFamily: fonts.ui },
    footerNote: { color: colors.muted, textAlign: 'center' },
    receiptWrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: space.xxl,
      gap: space.md,
    },
    check: {
      width: 64,
      height: 64,
      borderRadius: radius.pill,
      backgroundColor: colors.positiveSoft,
      borderWidth: 1.5,
      borderColor: colors.positiveBorder,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: space.xs,
    },
    receiptAmount: {
      color: colors.text,
      fontFamily: fonts.display,
      fontSize: 38,
      lineHeight: 44,
      letterSpacing: -0.8,
      fontVariant: ['tabular-nums'],
    },
    receiptBal: {
      color: colors.positive,
      fontFamily: fonts.uiBold,
    },
    receiptCard: {
      width: '100%',
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.hairline,
      paddingHorizontal: space.lg,
      marginTop: space.sm,
      ...elevation('card', isDark),
    },
    receiptRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: space.md,
    },
    receiptDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.hairline,
    },
    done: { alignSelf: 'stretch', marginTop: space.md },
  });
