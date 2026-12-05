import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { GameShell } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Button, Card, Text } from '../../src/components/ui';
import { COLOR_OPTIONS, type ColorId } from '../../src/games/config';
import { rollColors } from '../../src/games/color';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount } from '../../src/hooks';
import { useStore, type Txn } from '../../src/store';
import { colors, radius } from '../../src/theme';

const INITIAL: ColorId[] = ['red', 'blue', 'green'];

function colorOf(id: ColorId) {
  return COLOR_OPTIONS.find((option) => option.id === id) ?? COLOR_OPTIONS[0]!;
}

function randomDice(): ColorId[] {
  return [0, 1, 2].map(
    () => COLOR_OPTIONS[Math.floor(Math.random() * COLOR_OPTIONS.length)]!.id,
  );
}

export default function ColorGame() {
  const [stake, setStake] = useState(10);
  const [pick, setPick] = useState<ColorId>('red');
  const [busy, setBusy] = useState(false);
  const [dice, setDice] = useState<ColorId[]>(INITIAL);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<{ message: string; deposit: boolean } | null>(null);
  const reduced = useReducedMotion();
  const timers = useGameTimers();
  useSettleOnUnmount('color');

  const finish = (id: string) => {
    const txn = useStore.getState().finishRound(id);
    setResult(txn);
    setBusy(false);
    if (txn.payout > 0) haptic('success');
    if (txn.payout >= txn.stake * 10) setShowWin(true);
  };

  const roll = () => {
    if (busy) return;
    const outcome = rollColors(pick, Math.random);
    const payout = Math.floor(stake * outcome.multiplier);
    const begun = useStore.getState().beginRound({ game: 'color', stake, payout });
    if ('error' in begun) {
      haptic('error');
      setError(
        begun.error === 'insufficient'
          ? { message: 'Kulang ang balance para sa tayang ito.', deposit: true }
          : { message: 'Hindi valid ang taya. Ayusin ang stake.', deposit: false },
      );
      return;
    }

    setError(null);
    setBusy(true);
    setResult(null);
    setShowWin(false);

    if (reduced) {
      setDice(outcome.dice);
      timers.setTimeoutSafe(() => finish(begun.id), 250);
      return;
    }

    timers.setIntervalSafe(() => setDice(randomDice()), 80);
    timers.setTimeoutSafe(() => {
      timers.clearIntervalSafe();
      setDice(outcome.dice);
      haptic('selection');
      timers.setTimeoutSafe(() => finish(begun.id), 300);
    }, 1100);
  };

  return (
    <GameShell
      game="color"
      title="Perya Color"
      stake={stake}
      onStake={setStake}
      busy={busy}
      actionLabel={busy ? 'Rolling…' : 'Roll dice'}
      onAction={roll}
      result={result}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.stage}>
        <View style={styles.diceRow}>
          {dice.map((id, index) => {
            const option = colorOf(id);
            return (
              <View
                key={index}
                style={[styles.die, { borderColor: option.hex }]}
                accessibilityLabel={`Die ${index + 1}: ${option.label}`}
              >
                <View style={[styles.dot, { backgroundColor: option.hex }]} />
              </View>
            );
          })}
        </View>

        <View style={styles.choices}>
          {COLOR_OPTIONS.map((option) => {
            const active = pick === option.id;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityLabel={`Bet on ${option.label}`}
                accessibilityState={{ selected: active, disabled: busy }}
                disabled={busy}
                onPress={() => {
                  haptic('selection');
                  setPick(option.id);
                }}
                style={({ pressed }) => [
                  styles.choice,
                  active && { borderColor: option.hex, backgroundColor: colors.elevated },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}
              >
                <View style={[styles.swatch, { backgroundColor: option.hex }]} />
                <Text variant="label">{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text variant="caption" style={styles.caption}>
          1 match = 2x · 2 matches = 3x · 3 matches = 4x
        </Text>
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <Text variant="caption" style={styles.errorText}>
            {error.message}
          </Text>
          {error.deposit ? (
            <Button
              title="Deposit demo money"
              variant="ghost"
              onPress={() => router.push('/deposit')}
            />
          ) : null}
        </Card>
      ) : null}
    </GameShell>
  );
}

const styles = StyleSheet.create({
  stage: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: 16,
    gap: 16,
  },
  diceRow: { flexDirection: 'row', gap: 12, justifyContent: 'center' },
  die: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    borderWidth: 2,
    backgroundColor: colors.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 34, height: 34, borderRadius: 17 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    flexBasis: '31%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.ink,
  },
  swatch: { width: 12, height: 12, borderRadius: 6 },
  caption: { color: colors.muted, textAlign: 'center' },
  errorCard: { borderColor: 'rgba(255,107,107,0.4)', gap: 10 },
  errorText: { color: colors.coral },
});
