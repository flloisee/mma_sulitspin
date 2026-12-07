import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { GameShell, type GameError } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { PressableScale, Text } from '../../src/components/ui';
import { flipCoin, type CoinSide } from '../../src/games/coinflip';
import { beginnerBestChance } from '../../src/games/config';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount, useTheme } from '../../src/hooks';
import { EASE_IN_OUT, EASE_OUT } from '../../src/motion';
import { useStore, type Txn } from '../../src/store';
import {
  elevation,
  fonts,
  radius,
  space,
  type ThemeColors,
} from '../../src/theme';

const SIDES: CoinSide[] = ['heads', 'tails'];
const COIN_HEADS = require('../../assets/coin-heads.png');
const COIN_TAILS = require('../../assets/coin-tails.png');

export default function CoinFlip() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const [stake, setStake] = useState(10);
  const [pick, setPick] = useState<CoinSide>('heads');
  const [busy, setBusy] = useState(false);
  const [landed, setLanded] = useState<CoinSide | null>(null);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<GameError | null>(null);
  const reward = useSharedValue(0);
  const tossArc = useSharedValue(0);
  const reduced = useReducedMotion();
  const timers = useGameTimers();
  useSettleOnUnmount('coinflip');

  const flipStyle = useAnimatedStyle(() => {
    const lift = interpolate(tossArc.get(), [0, 1], [0, -24], Extrapolation.CLAMP);
    const scale = interpolate(tossArc.get(), [0, 1], [1, 1.1], Extrapolation.CLAMP);
    return {
      transform: [
        { perspective: 900 },
        { translateY: lift },
        { scale },
        { rotateY: `${reward.get()}deg` },
      ],
    };
  });

  const shadowStyle = useAnimatedStyle(() => {
    const scale = interpolate(tossArc.get(), [0, 1], [1, 0.72], Extrapolation.CLAMP);
    const opacity = interpolate(
      tossArc.get(),
      [0, 1],
      [0.45, 0.16],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [{ scaleX: scale }, { scaleY: scale }],
    };
  });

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
    const bestChance = beginnerBestChance(
      useStore.getState().wallet.roundsPlayed,
    );
    const outcome = flipCoin(pick, Math.random, bestChance);
    const payout = Math.floor(stake * outcome.multiplier);
    const begun = useStore
      .getState()
      .beginRound({ game: 'coinflip', stake, payout });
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
    haptic('light');

    const desired = outcome.side === 'heads' ? 0 : 180;
    const current = ((reward.get() % 360) + 360) % 360;
    const delta = (desired - current + 360) % 360;
    const duration = reduced ? 0 : 1120;
    reward.set(
      withTiming(reward.get() + 360 * 4 + delta, {
        duration,
        easing: EASE_OUT,
      }),
    );
    if (!reduced) {
      tossArc.set(
        withSequence(
          withTiming(1, { duration: 420, easing: EASE_OUT }),
          withTiming(0, { duration: 700, easing: EASE_IN_OUT }),
        ),
      );
    }

    timers.setTimeoutSafe(() => {
      const txn = useStore.getState().finishRound(begun.id);
      setResult(txn);
      setLanded(outcome.side);
      setBusy(false);
      haptic(txn.payout > 0 ? 'success' : 'medium');
      if (txn.payout >= txn.stake * 10) setShowWin(true);
    }, duration + 60);
  };

  const won = (result?.payout ?? 0) > 0;

  return (
    <GameShell
      game="coinflip"
      title="Coin Flip"
      stake={stake}
      onStake={setStake}
      busy={busy}
      actionLabel={busy ? 'Flipping…' : `Flip for ${pick}`}
      onAction={toss}
      result={result}
      error={error}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.stage}>
        <LinearGradient
          colors={[colors.felt, colors.feltDeep]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.stageHead}>
          <Text variant="caption" style={styles.stageLabel}>
            {landed ? `Landed on ${landed}` : 'Call the coin'}
          </Text>
          <View style={styles.oddsPill}>
            <Text variant="micro" style={styles.oddsLabel}>
              2x payout
            </Text>
          </View>
        </View>

        <View style={styles.coinStage}>
          <View style={[styles.coinRing, won && styles.coinRingWin]} />
          <Animated.View style={[styles.coinShadow, shadowStyle]} />
          <Animated.View style={[styles.coin, flipStyle]}>
            <Animated.Image
              source={COIN_HEADS}
              style={[styles.face, headsStyle]}
            />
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
                  variant="micro"
                  style={
                    active ? { color: colors.onAccent } : styles.sideOdds
                  }
                >
                  Pays 2x
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </View>
    </GameShell>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    stage: {
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.feltBorder,
      borderTopColor: colors.stageHighlight,
      padding: space.xl,
      gap: space.lg,
      alignItems: 'center',
      overflow: 'hidden',
      ...elevation('stage', isDark),
    },
    stageHead: {
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    stageLabel: { color: colors.stageText },
    oddsPill: {
      paddingHorizontal: space.sm + 2,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: 'rgba(10,9,8,0.34)',
      borderWidth: 1,
      borderColor: colors.accentBorder,
    },
    oddsLabel: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
    coinStage: {
      height: 186,
      justifyContent: 'center',
      alignItems: 'center',
    },
    coin: { width: 144, height: 144 },
    coinRing: {
      position: 'absolute',
      width: 170,
      height: 170,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: colors.accentBorder,
      backgroundColor: 'rgba(10,9,8,0.28)',
    },
    coinRingWin: {
      borderColor: colors.accentBright,
      borderWidth: 2,
      backgroundColor: 'rgba(229,169,36,0.12)',
    },
    coinShadow: {
      position: 'absolute',
      bottom: 8,
      width: 112,
      height: 16,
      borderRadius: radius.pill,
      backgroundColor: '#000000',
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
      borderRadius: radius.md,
      backgroundColor: 'rgba(10,9,8,0.36)',
      borderWidth: 1,
      borderColor: colors.feltBorder,
      alignItems: 'center',
      gap: 3,
    },
    sideCardActive: {
      backgroundColor: colors.accentBright,
      borderColor: colors.accentBright,
    },
    sideOdds: { color: colors.stageMuted, fontVariant: ['tabular-nums'] },
  });
