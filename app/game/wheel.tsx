import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import { GameShell } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Button, Card, Text } from '../../src/components/ui';
import { multiplierText } from '../../src/format';
import { beginnerBestChance, WHEEL_SEGMENTS } from '../../src/games/config';
import { spinWheel } from '../../src/games/wheel';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount } from '../../src/hooks';
import { useStore, type Txn } from '../../src/store';
import { colors } from '../../src/theme';

const SIZE = 280;
const CENTER = SIZE / 2;
const RADIUS = 132;
const STEP = 360 / WHEEL_SEGMENTS.length;

const SLICE_COLORS: Record<number, string> = {
  0: '#1B1E27',
  1: '#2A2F3D',
  2: '#4A3B1E',
  3: '#5C471C',
  5: '#8A6420',
  10: '#B98625',
  50: '#F4C95D',
};

function point(angle: number, radius: number) {
  const rad = (angle * Math.PI) / 180;
  return { x: CENTER + radius * Math.cos(rad), y: CENTER + radius * Math.sin(rad) };
}

function slicePath(start: number, end: number) {
  const from = point(start, RADIUS);
  const to = point(end, RADIUS);
  return `M ${CENTER} ${CENTER} L ${from.x} ${from.y} A ${RADIUS} ${RADIUS} 0 0 1 ${to.x} ${to.y} Z`;
}

export default function Wheel() {
  const [stake, setStake] = useState(10);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<{ message: string; deposit: boolean } | null>(null);
  const rotation = useSharedValue(0);
  const reduced = useReducedMotion();
  const timers = useGameTimers();
  useSettleOnUnmount('wheel');

  const rotationStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const slices = useMemo(
    () =>
      WHEEL_SEGMENTS.map((segment, index) => {
        const start = index * STEP - 90;
        const mid = start + STEP / 2;
        const label = point(mid, RADIUS * 0.72);
        return { segment, path: slicePath(start, start + STEP), label };
      }),
    [],
  );

  const spin = () => {
    if (busy) return;
    const bestChance = beginnerBestChance(useStore.getState().wallet.roundsPlayed);
    const outcome = spinWheel(Math.random, bestChance);
    const payout = Math.floor(stake * outcome.multiplier);
    const begun = useStore.getState().beginRound({ game: 'wheel', stake, payout });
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

    const center = -90 + (outcome.index + 0.5) * STEP;
    const desired = (((-90 - center) % 360) + 360) % 360;
    const current = (((rotation.value % 360) + 360) % 360);
    const delta = (desired - current + 360) % 360;
    const duration = reduced ? 0 : 4000;
    rotation.value = withTiming(rotation.value + 360 * 5 + delta, {
      duration,
      easing: Easing.bezier(0.23, 1, 0.32, 1),
    });

    timers.setTimeoutSafe(() => {
      const txn = useStore.getState().finishRound(begun.id);
      setResult(txn);
      setBusy(false);
      if (txn.payout > 0) haptic('success');
      if (txn.payout >= txn.stake * 10) setShowWin(true);
    }, duration + 60);
  };

  return (
    <GameShell
      game="wheel"
      title="Sulit Wheel"
      stake={stake}
      onStake={setStake}
      busy={busy}
      actionLabel={busy ? 'Spinning…' : 'Spin'}
      onAction={spin}
      result={result}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.wheelWrap}>
        <View style={styles.pointer}>
          <MaterialCommunityIcons name="menu-down" size={22} color={colors.gold} />
        </View>
        <Animated.View style={[styles.wheel, rotationStyle]}>
          <Svg width={SIZE} height={SIZE}>
            {slices.map(({ segment, path }, index) => (
              <Path
                key={index}
                d={path}
                fill={SLICE_COLORS[segment.multiplier] ?? colors.elevated}
                stroke={colors.ink}
                strokeWidth={2}
              />
            ))}
            {slices.map(({ segment, label }, index) => (
              <SvgText
                key={`label-${index}`}
                x={label.x}
                y={label.y + 4}
                fill={segment.multiplier === 50 ? colors.ink : colors.text}
                fontSize={12}
                fontWeight="700"
                textAnchor="middle"
              >
                {multiplierText(segment.multiplier)}
              </SvgText>
            ))}
          </Svg>
        </Animated.View>
        <View style={styles.hub}>
          <Text variant="label" style={styles.hubText}>
            Spin
          </Text>
        </View>
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <Text variant="caption" style={styles.errorText}>
            {error.message}
          </Text>
          {error.deposit ? (
            <Button title="Deposit" variant="ghost" onPress={() => router.push('/deposit')} />
          ) : null}
        </Card>
      ) : null}
    </GameShell>
  );
}

const styles = StyleSheet.create({
  wheelWrap: { alignSelf: 'center', width: SIZE, height: SIZE + 12, marginTop: 4 },
  wheel: { width: SIZE, height: SIZE },
  pointer: { position: 'absolute', top: -8, left: CENTER - 10, zIndex: 5 },
  hub: {
    position: 'absolute',
    top: CENTER - 24,
    left: CENTER - 24,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.gold,
    borderWidth: 3,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubText: { color: colors.ink, fontSize: 10, letterSpacing: 0 },
  errorCard: { borderColor: 'rgba(255,107,107,0.4)', gap: 10 },
  errorText: { color: colors.coral },
});
