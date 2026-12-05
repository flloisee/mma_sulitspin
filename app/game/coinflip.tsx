import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { GameShell } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Button, Card, Chip, Text } from '../../src/components/ui';
import { beginnerBestChance } from '../../src/games/config';
import { flipCoin, type CoinSide } from '../../src/games/coinflip';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount } from '../../src/hooks';
import { useStore, type Txn } from '../../src/store';
import { colors, radius } from '../../src/theme';

const SIDES: CoinSide[] = ['heads', 'tails'];

export default function CoinFlip() {
  const [stake, setStake] = useState(10);
  const [pick, setPick] = useState<CoinSide>('heads');
  const [busy, setBusy] = useState(false);
  const [landed, setLanded] = useState<CoinSide | null>(null);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<{ message: string; deposit: boolean } | null>(null);
  const reward = useSharedValue(0);
  const reduced = useReducedMotion();
  const timers = useGameTimers();
  useSettleOnUnmount('coinflip');

  const flipStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${reward.value}deg` }],
  }));

  const toss = () => {
    if (busy) return;
    const bestChance = beginnerBestChance(useStore.getState().wallet.roundsPlayed);
    const outcome = flipCoin(pick, Math.random, bestChance);
    const payout = Math.floor(stake * outcome.multiplier);
    const begun = useStore.getState().beginRound({ game: 'coinflip', stake, payout });
    if ('error' in begun) {
      haptic('error');
      setError(
        begun.error === 'insufficient'
          ? { message: 'Not enough balance for this bet.', deposit: true }
          : { message: 'Invalid bet. Adjust the stake.', deposit: false },
      );
      return;
    }

    setError(null);
    setBusy(true);
    setResult(null);
    setShowWin(false);
    setLanded(null);

    const desired = outcome.side === 'heads' ? 0 : 180;
    const current = ((reward.value % 360) + 360) % 360;
    const delta = (desired - current + 360) % 360;
    const duration = reduced ? 0 : 1200;
    reward.value = withTiming(reward.value + 360 * 4 + delta, {
      duration,
      easing: Easing.bezier(0.23, 1, 0.32, 1),
    });

    timers.setTimeoutSafe(() => {
      const txn = useStore.getState().finishRound(begun.id);
      setResult(txn);
      setLanded(outcome.side);
      setBusy(false);
      if (txn.payout > 0) haptic('success');
      if (txn.payout >= txn.stake * 10) setShowWin(true);
    }, duration + 60);
  };

  return (
    <GameShell
      game="coinflip"
      title="Coin Flip"
      stake={stake}
      onStake={setStake}
      busy={busy}
      actionLabel={busy ? 'Flipping…' : 'Flip coin'}
      onAction={toss}
      result={result}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.stage}>
        <View style={styles.coinStage}>
          <Animated.View style={[styles.coin, flipStyle]}>
            <LinearGradient
              colors={[colors.gold, '#C99A35']}
              style={[styles.face, styles.faceFront]}
            >
              <Text style={[styles.faceText, { color: colors.ink }]}>H</Text>
              <Text variant="label" style={[styles.faceLabel, { color: colors.ink }]}>
                HEADS
              </Text>
            </LinearGradient>
            <LinearGradient
              colors={[colors.elevated, colors.surface]}
              style={[styles.face, styles.faceBack]}
            >
              <Text style={styles.faceText}>T</Text>
              <Text variant="label" style={styles.faceLabel}>
                TAILS
              </Text>
            </LinearGradient>
          </Animated.View>
        </View>

        <View style={styles.choices}>
          {SIDES.map((side) => (
            <Chip
              key={side}
              label={side === 'heads' ? 'Heads' : 'Tails'}
              active={pick === side}
              disabled={busy}
              onPress={() => {
                haptic('selection');
                setPick(side);
              }}
            />
          ))}
        </View>
        <Text variant="caption" style={styles.caption}>
          {landed
            ? `Landed on ${landed}.`
            : 'Pick a side. 47% win chance, 2x payout.'}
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
    padding: 20,
    gap: 16,
    alignItems: 'center',
  },
  coinStage: {
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 8,
  },
  coin: { width: 150, height: 150 },
  face: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.ink,
    backfaceVisibility: 'hidden',
    gap: 2,
  },
  faceFront: {},
  faceBack: { transform: [{ rotateY: '180deg' }] },
  faceText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 58,
    lineHeight: 64,
    color: colors.gold,
  },
  faceLabel: { color: colors.muted, letterSpacing: 2, fontSize: 10 },
  choices: { flexDirection: 'row', gap: 10 },
  caption: { color: colors.muted, textAlign: 'center' },
  errorCard: { borderColor: 'rgba(255,107,107,0.4)', gap: 10 },
  errorText: { color: colors.coral },
});
