import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { peso } from '../format';
import { haptic } from '../haptics';
import { useStore } from '../store';
import { colors, radius } from '../theme';
import { Button, Card, Chip, Text } from './ui';

const METHODS = ['GCash', 'Maya', 'Bank'];

export function MoneySheet({ mode }: { mode: 'deposit' | 'withdraw' }) {
  const balance = useStore((state) => state.wallet.balance);
  const deposit = useStore((state) => state.deposit);
  const withdraw = useStore((state) => state.withdraw);
  const [method, setMethod] = useState(METHODS[0]!);
  const [amountText, setAmountText] = useState('');
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<number | null>(null);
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
          ? 'Hindi pwedeng lumampas sa balance.'
          : 'Maglagay ng buong peso amount.',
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
        setReceipt(amount);
        haptic('success');
      } catch {
        haptic('error');
        setError('Hindi natuloy ang transaction. Subukan ulit.');
      } finally {
        setProcessing(false);
      }
    }, mode === 'deposit' ? 1200 : 1500);
  };

  if (receipt !== null) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
        <View style={styles.receiptWrap}>
          <View style={styles.check}>
            <Text style={styles.checkmark}>✓</Text>
          </View>
          <Text variant="title">
            {mode === 'deposit' ? 'Deposit complete' : 'Withdrawal complete'}
          </Text>
          <Text variant="display" style={styles.gold}>
            {peso(receipt)}
          </Text>
          <Text variant="caption" style={styles.muted}>
            {method} · demo transaction only
          </Text>
          <Button title="Done" onPress={() => router.back()} style={styles.done} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Text variant="title">
            {mode === 'deposit' ? 'Deposit' : 'Withdraw'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={8}
            onPress={() => router.back()}
            style={({ pressed }) => [styles.close, pressed && { opacity: 0.6 }]}
          >
            <Text variant="heading">✕</Text>
          </Pressable>
        </View>

        <View style={styles.content}>
          <Card style={styles.demoCard}>
            <Text variant="caption" style={styles.muted}>
              DEMO ONLY. Walang totoong pera at walang payment na nangyayari.
            </Text>
          </Card>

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
            {mode === 'withdraw' ? (
              <Text variant="caption" style={styles.muted}>
                Available: {peso(balance)}
              </Text>
            ) : null}
          </View>

          <View style={styles.quick}>
            {quick.map((value) => (
              <Chip
                key={value}
                label={peso(value)}
                active={amountText === String(value)}
                onPress={() => setAmountText(String(value))}
              />
            ))}
            {mode === 'withdraw' && balance > 0 ? (
              <Chip
                label="Max"
                onPress={() => setAmountText(String(balance))}
              />
            ) : null}
          </View>

          <View style={styles.field}>
            <Text variant="label" style={styles.label}>
              Method
            </Text>
            <View style={styles.quick}>
              {METHODS.map((name) => (
                <Chip
                  key={name}
                  label={name}
                  active={method === name}
                  onPress={() => setMethod(name)}
                />
              ))}
            </View>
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
                  ? 'Deposit demo money'
                  : 'Withdraw demo money'
            }
            onPress={submit}
            loading={processing}
            disabled={processing}
          />
          <Text variant="caption" style={styles.muted}>
            {mode === 'deposit'
              ? 'Credited instantly after the fake processing step.'
              : 'Fake processing and receipt. No money leaves the device.'}
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: 20, paddingTop: 4, gap: 16 },
  demoCard: { borderColor: 'rgba(244,201,93,0.25)' },
  muted: { color: colors.muted },
  gold: { color: colors.gold },
  field: { gap: 6 },
  label: { color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    paddingHorizontal: 16,
  },
  currency: { color: colors.muted, fontSize: 24 },
  amountInput: {
    flex: 1,
    color: colors.text,
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 30,
    paddingVertical: 14,
    fontVariant: ['tabular-nums'],
  },
  quick: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  error: { color: colors.coral },
  receiptWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 8,
  },
  check: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(71,209,138,0.14)',
    borderWidth: 1,
    borderColor: colors.jade,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  checkmark: { color: colors.jade, fontSize: 30 },
  done: { alignSelf: 'stretch', marginTop: 24 },
});
