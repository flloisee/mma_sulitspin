import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { GameShell, type GameError } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { PressableScale, Text } from '../../src/components/ui';
import { rollColorDice, rollColors } from '../../src/games/color';
import {
  beginnerBestChance,
  COLOR_OPTIONS,
  type ColorId,
} from '../../src/games/config';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount, useTheme } from '../../src/hooks';
import { SPRING } from '../../src/motion';
import { useStore, type Txn } from '../../src/store';
import {
  elevation,
  fonts,
  radius,
  space,
  type ThemeColors,
} from '../../src/theme';

const INITIAL: ColorId[] = ['red', 'blue', 'green'];

function colorOf(id: ColorId) {
  return COLOR_OPTIONS.find((option) => option.id === id) ?? COLOR_OPTIONS[0]!;
}

function DieTile({
  id,
  index,
  landPulse,
  matched,
  colors,
  styles,
}: {
  id: ColorId;
  index: number;
  landPulse: number;
  matched: boolean;
  colors: ThemeColors;
  styles: ReturnType<typeof makeStyles>;
}) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const translateY = useSharedValue(0);
  const option = colorOf(id);

  useEffect(() => {
    if (landPulse === 0 || reduced) return;
    const stagger = index * 45;
    scale.set(0.92);
    translateY.set(-10);
    scale.set(withDelay(stagger, withSpring(1, SPRING.reel)));
    translateY.set(withDelay(stagger, withSpring(0, SPRING.reel)));
  }, [landPulse, index, reduced, scale, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }, { scale: scale.get() }],
  }));

  return (
    <Animated.View
      style={[
        styles.die,
        { backgroundColor: option.hex },
        matched && styles.dieMatched,
        animStyle,
      ]}
      accessibilityLabel={`Die ${index + 1}: ${option.label}`}
    >
      <View style={styles.dieSheen} />
      <Text
        variant="caption"
        style={[
          styles.dieLabel,
          option.id === 'yellow' && { color: colors.onAccent },
        ]}
      >
        {option.label}
      </Text>
    </Animated.View>
  );
}

export default function ColorGame() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const [stake, setStake] = useState(10);
  const [pick, setPick] = useState<ColorId>('red');
  const [busy, setBusy] = useState(false);
  const [dice, setDice] = useState<ColorId[]>(INITIAL);
  const [landPulse, setLandPulse] = useState(0);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<GameError | null>(null);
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
    const bestChance = beginnerBestChance(
      useStore.getState().wallet.roundsPlayed,
    );
    const outcome = rollColors(pick, Math.random, bestChance);
    const payout = Math.floor(stake * outcome.multiplier);
    const begun = useStore.getState().beginRound({ game: 'color', stake, payout });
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
    haptic('light');

    if (reduced) {
      setDice(outcome.dice);
      timers.setTimeoutSafe(() => finish(begun.id), 220);
      return;
    }

    timers.setIntervalSafe(() => setDice(rollColorDice(Math.random)), 75);
    timers.setTimeoutSafe(() => {
      timers.clearIntervalSafe();
      setDice(outcome.dice);
      setLandPulse((n) => n + 1);
      haptic('medium');
      timers.setTimeoutSafe(() => finish(begun.id), 280);
    }, 980);
  };

  return (
    <GameShell
      game="color"
      title="Perya Color"
      stake={stake}
      onStake={setStake}
      busy={busy}
      actionLabel={busy ? 'Rolling…' : 'Drop 3 dice'}
      onAction={roll}
      result={result}
      error={error}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.feltTable}>
        <LinearGradient
          colors={[colors.felt, colors.feltDeep]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.feltHead}>
          <Text variant="caption" style={styles.feltLabel}>
            Baize color board
          </Text>
          <Text variant="micro" style={styles.feltOdds}>
            1 = 2x · 2 = 3x · 3 = 4x
          </Text>
        </View>

        <View style={styles.diceTray}>
          {dice.map((id, index) => (
            <DieTile
              key={index}
              id={id}
              index={index}
              landPulse={landPulse}
              matched={!busy && result !== null && id === pick}
              colors={colors}
              styles={styles}
            />
          ))}
        </View>

        <View style={styles.board}>
          {COLOR_OPTIONS.map((option) => {
            const active = pick === option.id;
            const darkInk = option.id === 'yellow';
            return (
              <PressableScale
                key={option.id}
                scaleTo={0.96}
                accessibilityRole="button"
                accessibilityLabel={`Bet on ${option.label}`}
                accessibilityState={{ selected: active, disabled: busy }}
                disabled={busy}
                onPress={() => {
                  haptic('selection');
                  setPick(option.id);
                }}
                style={[
                  styles.square,
                  { backgroundColor: option.hex },
                  active && styles.squareActive,
                ]}
              >
                <Text
                  variant="label"
                  style={[
                    styles.squareText,
                    darkInk && { color: colors.onAccent },
                  ]}
                >
                  {option.label}
                </Text>
                {active ? (
                  <View style={styles.checkBadge}>
                    <MaterialCommunityIcons
                      name="check"
                      size={12}
                      color={colors.stageText}
                    />
                  </View>
                ) : null}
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
    feltTable: {
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.feltBorder,
      borderTopColor: colors.stageHighlight,
      padding: space.xl,
      gap: space.lg,
      overflow: 'hidden',
      ...elevation('stage', isDark),
    },
    feltHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    feltLabel: { color: colors.stageText },
    feltOdds: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
    diceTray: {
      flexDirection: 'row',
      gap: space.md,
      justifyContent: 'center',
      paddingVertical: space.lg,
      paddingHorizontal: space.md,
      borderRadius: radius.md,
      backgroundColor: 'rgba(10,9,8,0.38)',
      borderWidth: 1,
      borderColor: colors.feltBorder,
    },
    die: {
      width: 74,
      height: 74,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: 'rgba(255,255,255,0.28)',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      ...elevation('card', true),
    },
    dieSheen: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 24,
      backgroundColor: 'rgba(255,255,255,0.16)',
    },
    dieMatched: {
      borderColor: colors.accentBright,
      borderWidth: 2.5,
    },
    dieLabel: {
      color: '#FFFFFF',
      fontFamily: fonts.uiBold,
    },
    board: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
    square: {
      flexBasis: '31%',
      flexGrow: 1,
      minHeight: 58,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: 'rgba(14,13,12,0.28)',
      borderTopColor: 'rgba(255,255,255,0.28)',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: space.sm,
    },
    squareActive: {
      borderColor: colors.accentBright,
      borderTopColor: colors.accentBright,
      borderWidth: 2.5,
    },
    squareText: {
      color: '#FFFFFF',
      fontFamily: fonts.uiBold,
    },
    checkBadge: {
      position: 'absolute',
      top: 6,
      right: 6,
      width: 18,
      height: 18,
      borderRadius: radius.pill,
      backgroundColor: colors.stageBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
