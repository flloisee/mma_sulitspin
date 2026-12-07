import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { GameShell } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Button, Card, PressableScale, Text } from '../../src/components/ui';
import { flipCoin, type CoinSide } from '../../src/games/coinflip';
import { beginnerBestChance } from '../../src/games/config';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount, useTheme } from '../../src/hooks';
import { EASE_OUT } from '../../src/motion';
import { useStore, type Txn } from '../../src/store';
import { fonts, radius, space, type ThemeColors } from '../../src/theme';

const SIDES: CoinSide[] = ['heads', 'tails'];
const COIN_HEADS = require('../../assets/coin-heads.png');
const COIN_TAILS = require('../../assets/coin-tails.png');

export default function CoinFlip() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [stake, setStake] = useState(10);
  const [pick, setPick] = useState<CoinSide>('heads');
  const [busy, setBusy] = useState(false);
  const [landed, setLanded] = useState<CoinSide | null>(null);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<{ message: string; deposit: boolean } | null>(null);
  const reward = useSharedValue(0);
  const tossScale = useSharedValue(1);
  const reduced = useReducedMotion();
  const timers = useGameTimers();
  useSettleOnUnmount('coinflip');

  const flipStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 800 },
      { scale: tossScale.get() },
      { rotateY: `${reward.get()}deg` },
    ],
  }));

  // Backface culling is unreliable on Image, so pick the face that is toward the camera.
  const headsStyle = useAnimatedStyle(() => {
    const angle = ((reward.get() % 360) + 360) % 360;
    return { opacity: angle < 90 || angle > 270 ? 1 : 0 };
  });

  const tailsStyle = useAnimatedStyle(() => {
    const angle = ((reward.get() % 360) + 360) % 360;
    return { opacity: angle >= 90 && angle <= 270 ? 1 : 0 };
  });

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
          ? { message: 'Not enough balance for this stake', deposit: true }
          : { message: 'Invalid bet · Adjust the stake', deposit: false },
      );
      return;
    }

    setError(null);
    setBusy(true);
    setResult(null);
    setShowWin(false);
    setLanded(null);

    const desired = outcome.side === 'heads' ? 0 : 180;
    const current = ((reward.get() % 360) + 360) % 360;
    const delta = (desired - current + 360) % 360;
    const duration = reduced ? 0 : 1150;
    reward.set(
      withTiming(reward.get() + 360 * 4 + delta, {
        duration,
        easing: EASE_OUT,
      }),
    );
    if (!reduced) {
      tossScale.set(
        withSequence(
          withTiming(1.08, { duration: 420, easing: EASE_OUT }),
          withTiming(1, { duration: 730, easing: EASE_OUT }),
        ),
      );
    }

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
        <View style={styles.stageHead}>
          <Text variant="caption" style={styles.stageLabel}>
            {landed ? `Landed on ${landed}` : 'Call the coin'}
          </Text>
          <Text variant="caption" style={styles.oddsLabel}>
            2x payout
          </Text>
        </View>

        <View style={styles.coinStage}>
          <View style={styles.coinRing} />
          <Animated.View style={[styles.coin, flipStyle]}>
            <Animated.Image source={COIN_HEADS} style={[styles.face, headsStyle]} />
            <Animated.Image
              source={COIN_TAILS}
              style={[styles.face, styles.faceBack, tailsStyle]}
            />
          </Animated.View>
        </View>

        <View style={styles.choices}>
          {SIDES.map((side) => {
            const active = pick === side;
            return (
              <PressableScale
                key={side}
                scaleTo={0.97}
                accessibilityRole="button"
                accessibilityState={{ selected: active, disabled: busy }}
                disabled={busy}
                onPress={() => {
                  haptic('selection');
                  setPick(side);
                }}
                style={[styles.sideCard, active && styles.sideCardActive]}
              >
                <Text
                  variant="heading"
                  style={
                    active
                      ? { color: colors.onAccent }
                      : { color: colors.stageText }
                  }
                >
                  {side === 'heads' ? 'Heads' : 'Tails'}
                </Text>
                <Text
                  variant="caption"
                  style={active ? { color: colors.onAccent } : styles.sideOdds}
                >
                  Pays 2x
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <Text variant="caption" style={styles.errorText}>
            {error.message}
          </Text>
          {error.deposit ? (
            <Button
              title="Cash in"
              variant="ghost"
              onPress={() => router.push('/deposit')}
            />
          ) : null}
        </Card>
      ) : null}
    </GameShell>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    stage: {
      backgroundColor: colors.felt,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.feltBorder,
      padding: space.xl,
      gap: space.lg,
      alignItems: 'center',
    },
    stageHead: {
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    stageLabel: { color: colors.stageText },
    oddsLabel: {
      color: colors.accentBright,
      fontFamily: fonts.ui,
      fontVariant: ['tabular-nums'],
    },
    coinStage: {
      height: 168,
      justifyContent: 'center',
      alignItems: 'center',
    },
    coin: { width: 144, height: 144 },
    coinRing: {
      position: 'absolute',
      width: 164,
      height: 164,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: colors.accentBorder,
      backgroundColor: 'rgba(14,13,12,0.28)',
    },
    face: {
      position: 'absolute',
      width: 144,
      height: 144,
      backfaceVisibility: 'hidden',
    },
    faceBack: { transform: [{ rotateY: '180deg' }] },
    choices: { alignSelf: 'stretch', flexDirection: 'row', gap: space.md },
    sideCard: {
      flex: 1,
      paddingVertical: space.md,
      borderRadius: radius.sm,
      backgroundColor: 'rgba(14,13,12,0.34)',
      borderWidth: 1,
      borderColor: colors.feltBorder,
      alignItems: 'center',
      gap: space.xs,
    },
    sideCardActive: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    sideOdds: { color: colors.stageMuted, fontVariant: ['tabular-nums'] },
    errorCard: { borderColor: colors.negativeBorder, gap: space.md },
    errorText: { color: colors.negative },
  });
