import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GameShell } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Button, Card, Text } from '../../src/components/ui';
import { beginnerBestChance } from '../../src/games/config';
import { hasCrashed, multiplierAt, sampleCrashPoint } from '../../src/games/crash';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount } from '../../src/hooks';
import { useStore, type Txn } from '../../src/store';
import { colors, radius } from '../../src/theme';

interface Round {
  id: string;
  stake: number;
  startedAt: number;
  point: number;
}

export default function Crash() {
  const [stake, setStake] = useState(20);
  const [busy, setBusy] = useState(false);
  const [multiplier, setMultiplier] = useState(1);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<{ message: string; deposit: boolean } | null>(null);
  const round = useRef<Round | null>(null);
  const timers = useGameTimers();
  useSettleOnUnmount('crash');

  const crashNow = () => {
    const current = round.current;
    if (!current) return;
    timers.clearIntervalSafe();
    const txn = useStore.getState().finishRound(current.id, 0);
    setResult(txn);
    setBusy(false);
    haptic('error');
  };

  const start = () => {
    if (busy) return;
    const bestChance = beginnerBestChance(useStore.getState().wallet.roundsPlayed);
    const point = sampleCrashPoint(Math.random, bestChance);
    const begun = useStore.getState().beginRound({ game: 'crash', stake });
    if ('error' in begun) {
      haptic('error');
      setError(
        begun.error === 'insufficient'
          ? { message: 'Not enough balance for this bet.', deposit: true }
          : { message: 'Invalid bet. Adjust the stake.', deposit: false },
      );
      return;
    }

    round.current = { id: begun.id, stake, startedAt: Date.now(), point };
    setError(null);
    setResult(null);
    setShowWin(false);
    setMultiplier(1);
    setBusy(true);

    timers.setIntervalSafe(() => {
      const current = round.current;
      if (!current) return;
      const elapsed = Date.now() - current.startedAt;
      const value = multiplierAt(elapsed, current.point);
      setMultiplier(value);
      if (hasCrashed(elapsed, current.point)) crashNow();
    }, 80);
  };

  const cashOut = () => {
    const current = round.current;
    if (!current || !busy) return;
    const elapsed = Date.now() - current.startedAt;
    const value = multiplierAt(elapsed, current.point);
    if (hasCrashed(elapsed, current.point)) {
      crashNow();
      return;
    }
    timers.clearIntervalSafe();
    const payout = Math.floor(current.stake * value);
    const txn = useStore.getState().finishRound(current.id, payout);
    setResult(txn);
    setBusy(false);
    setMultiplier(value);
    haptic('success');
    if (txn.payout >= txn.stake * 10) setShowWin(true);
  };

  const bust = result?.game === 'crash' && result.payout === 0;

  return (
    <GameShell
      game="crash"
      title="Crash"
      stake={stake}
      onStake={setStake}
      busy={busy}
      actionLabel={busy ? 'Cash out' : 'Start round'}
      onAction={busy ? cashOut : start}
      actionLoading={false}
      result={result}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.stage}>
        <Text variant="label" style={styles.kicker}>
          {busy ? 'CURRENT MULTIPLIER' : result ? 'ROUND OVER' : 'READY'}
        </Text>
        <Text
          style={[
            styles.value,
            { color: bust ? colors.coral : busy ? colors.gold : colors.text },
          ]}
        >
          {multiplier.toFixed(2)}x
        </Text>
        <Text variant="caption" style={styles.caption}>
          {busy
            ? 'Cash out before it crashes. Timing uses the wall clock, so it stays fair in the background.'
            : bust
              ? 'Crashed. Nothing to recover.'
              : result
                ? 'Your win has been paid.'
                : '4% instant crash. Up to 50x. You choose when to cash out.'}
        </Text>
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <Text variant="caption" style={styles.errorText}>
            {error.message}
          </Text>
          {error.deposit ? (
            <Button
              title="Deposit"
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
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 8,
  },
  kicker: { color: colors.muted, letterSpacing: 2, fontSize: 11 },
  value: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 64,
    lineHeight: 72,
    fontVariant: ['tabular-nums'],
  },
  caption: { color: colors.muted, textAlign: 'center' },
  errorCard: { borderColor: 'rgba(255,107,107,0.4)', gap: 10 },
  errorText: { color: colors.coral },
});
