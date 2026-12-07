import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { GameShell } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Button, Card, PressableScale, Text } from '../../src/components/ui';
import { rollColorDice, rollColors } from '../../src/games/color';
import {
  beginnerBestChance,
  COLOR_OPTIONS,
  type ColorId,
} from '../../src/games/config';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount, useTheme } from '../../src/hooks';
import { DURATION, EASE_OUT } from '../../src/motion';
import { useStore, type Txn } from '../../src/store';
import { fonts, radius, space, type ThemeColors } from '../../src/theme';

const INITIAL: ColorId[] = ['red', 'blue', 'green'];

function colorOf(id: ColorId) {
  return COLOR_OPTIONS.find((option) => option.id === id) ?? COLOR_OPTIONS[0]!;
}

export default function ColorGame() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [stake, setStake] = useState(10);
  const [pick, setPick] = useState<ColorId>('red');
  const [busy, setBusy] = useState(false);
  const [dice, setDice] = useState<ColorId[]>(INITIAL);
  const [landPulse, setLandPulse] = useState(0);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<{ message: string; deposit: boolean } | null>(null);
  const reduced = useReducedMotion();
  const diceScale = useSharedValue(1);
  const timers = useGameTimers();
  useSettleOnUnmount('color');

  useEffect(() => {
    if (landPulse === 0 || reduced) return;
    diceScale.set(1.05);
    diceScale.set(withTiming(1, { duration: DURATION.state, easing: EASE_OUT }));
  }, [landPulse, reduced, diceScale]);

  const diceTrayStyle = useAnimatedStyle(() => ({
    transform: [{ scale: diceScale.get() }],
  }));

  const finish = (id: string) => {
    const txn = useStore.getState().finishRound(id);
    setResult(txn);
    setBusy(false);
    if (txn.payout > 0) haptic('success');
    if (txn.payout >= txn.stake * 10) setShowWin(true);
  };

  const roll = () => {
    if (busy) return;
    const bestChance = beginnerBestChance(useStore.getState().wallet.roundsPlayed);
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

    if (reduced) {
      setDice(outcome.dice);
      timers.setTimeoutSafe(() => finish(begun.id), 220);
      return;
    }

    timers.setIntervalSafe(() => setDice(rollColorDice(Math.random)), 80);
    timers.setTimeoutSafe(() => {
      timers.clearIntervalSafe();
      setDice(outcome.dice);
      setLandPulse((n) => n + 1);
      haptic('selection');
      timers.setTimeoutSafe(() => finish(begun.id), 280);
    }, 1050);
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
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.feltTable}>
        <View style={styles.feltHead}>
          <Text variant="caption" style={styles.feltLabel}>
            Color board
          </Text>
          <Text variant="caption" style={styles.feltOdds}>
            1 match 2x · 2 = 3x · 3 = 4x
          </Text>
        </View>

        <Animated.View style={[styles.diceTray, diceTrayStyle]}>
          {dice.map((id, index) => {
            const option = colorOf(id);
            const matched = !busy && result !== null && id === pick;
            return (
              <View
                key={index}
                style={[
                  styles.die,
                  { backgroundColor: option.hex },
                  matched && styles.dieMatched,
                ]}
                accessibilityLabel={`Die ${index + 1}: ${option.label}`}
              >
                <Text
                  variant="caption"
                  style={[
                    styles.dieLabel,
                    option.id === 'yellow' && { color: colors.onAccent },
                  ]}
                >
                  {option.label}
                </Text>
              </View>
            );
          })}
        </Animated.View>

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
    feltTable: {
      backgroundColor: colors.felt,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.feltBorder,
      padding: space.xl,
      gap: space.lg,
    },
    feltHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    feltLabel: { color: colors.stageText },
    feltOdds: {
      color: colors.accentBright,
      fontFamily: fonts.ui,
      fontVariant: ['tabular-nums'],
    },
    diceTray: {
      flexDirection: 'row',
      gap: space.md,
      justifyContent: 'center',
      paddingVertical: space.md,
      paddingHorizontal: space.md,
      borderRadius: radius.md,
      backgroundColor: 'rgba(14,13,12,0.34)',
      borderWidth: 1,
      borderColor: colors.feltBorder,
    },
    die: {
      width: 72,
      height: 72,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: 'rgba(255,255,255,0.22)',
      alignItems: 'center',
      justifyContent: 'center',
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
      minHeight: 56,
      borderRadius: radius.sm,
      borderWidth: 1.5,
      borderColor: 'rgba(14,13,12,0.28)',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: space.sm,
    },
    squareActive: {
      borderColor: colors.accentBright,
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
    errorCard: { borderColor: colors.negativeBorder, gap: space.md },
    errorText: { color: colors.negative },
  });
