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
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { maskMobile, peso } from '../format';
import { haptic } from '../haptics';
import { useTheme } from '../hooks';
import { DURATION, EASE_OUT } from '../motion';
import { useStore } from '../store';
import { fonts, radius, space, type ThemeColors } from '../theme';
import { Button, Chip, PressableScale, Text } from './ui';

interface Receipt {
  amount: number;
  method: string;
  refNo: string;
  at: number;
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
  const scale = useSharedValue(reduced ? 1 : 0.96);

  useEffect(() => {
    opacity.set(withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }));
    if (!reduced) {
      scale.set(withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }));
    }
  }, [opacity, scale, reduced]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <Animated.View style={[styles.receiptWrap, animStyle]}>
        <View style={styles.check}>
          <MaterialCommunityIcons
            name="check"
            size={28}
            color={colors.positive}
          />
        </View>
        <Text variant="label" style={styles.muted}>
          {mode === 'deposit' ? 'Cash in recorded' : 'Cash out recorded'}
        </Text>
        <Text variant="display" style={styles.receiptAmount}>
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
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const methods = useMemo(
    () =>
      [
        { id: 'GCash', sub: 'E-wallet', badge: 'G', color: colors.gcash },
        { id: 'Maya', sub: 'E-wallet', badge: 'M', color: colors.maya },
        { id: 'Bank', sub: 'InstaPay · BDO / BPI', badge: 'B', color: colors.actionBg },
      ] as const,
    [colors],
  );

  const [method, setMethod] = useState<string>('GCash');
  const [amountText, setAmountText] = useState('');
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
  const valid = whole && (mode === 'deposit' || amount <= balance);
  const quick = mode === 'deposit' ? [100, 300, 500, 1000] : [100, 500, 1000];

  const submit = () => {
    if (!valid) {
      haptic('error');
      setError(
        mode === 'withdraw' && whole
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
        setReceipt({ amount, method, refNo, at: now });
        haptic('success');
      } catch {
        haptic('error');
        setError('Transaction could not be completed');
      } finally {
        setProcessing(false);
      }
    }, mode === 'deposit' ? 900 : 1100);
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
                ? 'Add pesos to local wallet'
                : `Available ${peso(balance)}`}
            </Text>
          </View>
          <PressableScale
            scaleTo={0.94}
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={8}
            onPress={() => router.back()}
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
                    scaleTo={0.98}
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
                    <MaterialCommunityIcons
                      name={active ? 'radiobox-marked' : 'radiobox-blank'}
                      size={18}
                      color={active ? colors.text : colors.muted}
                    />
                  </PressableScale>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text variant="label" style={styles.label}>
              Amount
            </Text>
            <View style={styles.amountRow}>
              <Text variant="display" style={styles.currency}>
                ₱
              </Text>
              <TextInput
                accessibilityLabel="Amount in pesos"
                value={amountText}
                onChangeText={setAmountText}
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
                onPress={() => setAmountText(String(value))}
                style={styles.quickChip}
              />
            ))}
            {mode === 'withdraw' && balance > 0 ? (
              <Chip
                label="Max"
                onPress={() => setAmountText(String(balance))}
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
                  ? `Cash in via ${method}`
                  : `Cash out to ${method}`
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

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.ink },
    flex: { flex: 1 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: space.xl,
      paddingVertical: space.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.hairline,
      backgroundColor: colors.ink,
    },
    headerCopy: { gap: space.xs },
    close: {
      width: 36,
      height: 36,
      borderRadius: radius.sm,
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
    muted: { color: colors.muted },
    tabular: { fontVariant: ['tabular-nums'] },
    field: { gap: space.sm },
    label: { color: colors.secondary },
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
    },
    methodActive: {
      borderColor: colors.actionBg,
      backgroundColor: colors.elevated,
    },
    methodBadge: {
      width: 36,
      height: 36,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    methodBadgeText: {
      color: '#FFFFFF',
      fontFamily: fonts.uiBold,
      fontSize: 15,
    },
    methodCopy: { flex: 1, gap: space.xs },
    amountRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
      paddingHorizontal: space.lg,
      gap: space.sm,
    },
    currency: { color: colors.muted, fontSize: 24 },
    amountInput: {
      flex: 1,
      color: colors.text,
      fontFamily: fonts.display,
      fontSize: 32,
      paddingVertical: space.md,
      fontVariant: ['tabular-nums'],
    },
    quick: { flexDirection: 'row', gap: space.sm },
    quickChip: { flex: 1 },
    error: { color: colors.negative },
    footerNote: { color: colors.muted, textAlign: 'center' },
    receiptWrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: space.xxl,
      gap: space.md,
    },
    check: {
      width: 56,
      height: 56,
      borderRadius: radius.pill,
      backgroundColor: colors.positiveSoft,
      borderWidth: 1,
      borderColor: colors.positiveBorder,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: space.xs,
    },
    receiptAmount: {
      color: colors.text,
      fontFamily: fonts.display,
      fontSize: 36,
      lineHeight: 42,
      letterSpacing: -0.6,
      fontVariant: ['tabular-nums'],
    },
    receiptCard: {
      width: '100%',
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.hairline,
      paddingHorizontal: space.lg,
      marginTop: space.sm,
    },
    receiptRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: space.md,
    },
    receiptDivider: {
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
    },
    done: { alignSelf: 'stretch', marginTop: space.md },
  });
