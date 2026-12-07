import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { BrandMark } from '../../src/components/BrandMark';
import { GameShell } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Button, Card, Text } from '../../src/components/ui';
import { multiplierText } from '../../src/format';
import { beginnerBestChance, WHEEL_SEGMENTS } from '../../src/games/config';
import { spinWheel } from '../../src/games/wheel';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount, useTheme } from '../../src/hooks';
import { EASE_OUT } from '../../src/motion';
import { useStore, type Txn } from '../../src/store';
import { fonts, radius, space, type ThemeColors } from '../../src/theme';

const SIZE = 296;
const CENTER = SIZE / 2;
const OUTER_RIM = 144;
const RADIUS = 132;
const PIN_RADIUS = 138;
const STEP = 360 / WHEEL_SEGMENTS.length;

const SLICE_COLORS: Record<number, string> = {
  0: '#1D1A18',
  1: '#183F2E',
  2: '#1F354D',
  3: '#5C341A',
  5: '#7A2521',
  10: '#9A5B13',
  50: '#E5A924',
};

function point(angle: number, r: number) {
  const rad = (angle * Math.PI) / 180;
  return { x: CENTER + r * Math.cos(rad), y: CENTER + r * Math.sin(rad) };
}

function slicePath(start: number, end: number) {
  const from = point(start, RADIUS);
  const to = point(end, RADIUS);
  return `M ${CENTER} ${CENTER} L ${from.x} ${from.y} A ${RADIUS} ${RADIUS} 0 0 1 ${to.x} ${to.y} Z`;
}

export default function Wheel() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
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
    transform: [{ rotate: `${rotation.get()}deg` }],
  }));

  const slices = useMemo(
    () =>
      WHEEL_SEGMENTS.map((segment, index) => {
        const start = index * STEP - 90;
        const mid = start + STEP / 2;
        const label = point(mid, RADIUS * 0.72);
        const pin = point(start, PIN_RADIUS);
        return { segment, path: slicePath(start, start + STEP), label, pin };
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
          ? { message: 'Not enough balance for this stake', deposit: true }
          : { message: 'Invalid bet · Adjust the stake', deposit: false },
      );
      return;
    }

    setError(null);
    setBusy(true);
    setResult(null);
    setShowWin(false);

    const center = -90 + (outcome.index + 0.5) * STEP;
    const desired = (((-90 - center) % 360) + 360) % 360;
    const current = (((rotation.get() % 360) + 360) % 360);
    const delta = (desired - current + 360) % 360;
    const duration = reduced ? 0 : 3600;
    rotation.set(
      withTiming(rotation.get() + 360 * 5 + delta, {
        duration,
        easing: EASE_OUT,
      }),
    );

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
      actionLabel={busy ? 'Spinning…' : 'Spin wheel'}
      onAction={spin}
      result={result}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.stage}>
        <View style={styles.stageHeader}>
          <Text variant="caption" style={styles.stageKicker}>
            16-slot wheel
          </Text>
          <Text variant="caption" style={styles.topPrize}>
            Top 50x
          </Text>
        </View>

        <View style={styles.wheelWrap}>
          <View style={styles.pointer}>
            <Svg width={20} height={18} viewBox="0 0 20 18">
              <Polygon
                points="10,16 2,2 18,2"
                fill={colors.accentBright}
                stroke={colors.stageBg}
                strokeWidth={1.5}
              />
            </Svg>
          </View>
          <Animated.View style={[styles.wheel, rotationStyle]}>
            <Svg width={SIZE} height={SIZE}>
              <Circle
                cx={CENTER}
                cy={CENTER}
                r={OUTER_RIM}
                fill={colors.stageSurface}
                stroke={colors.accent}
                strokeWidth={2}
              />
              {slices.map(({ segment, path }, index) => (
                <Path
                  key={index}
                  d={path}
                  fill={SLICE_COLORS[segment.multiplier] ?? '#1D1A18'}
                  stroke={colors.stageBg}
                  strokeWidth={1.5}
                />
              ))}
              {slices.map(({ segment, label }, index) => (
                <SvgText
                  key={`label-${index}`}
                  x={label.x}
                  y={label.y + 4}
                  fill={segment.multiplier === 50 ? colors.onAccent : '#F4EEE4'}
                  fontSize={12}
                  fontWeight="600"
                  textAnchor="middle"
                >
                  {multiplierText(segment.multiplier)}
                </SvgText>
              ))}
              {slices.map(({ pin }, index) => (
                <Circle
                  key={`pin-${index}`}
                  cx={pin.x}
                  cy={pin.y}
                  r={2.5}
                  fill={index % 2 === 0 ? colors.accentBright : 'rgba(244,238,228,0.45)'}
                />
              ))}
            </Svg>
          </Animated.View>
          <View style={styles.hub}>
            <BrandMark
              size={24}
              color={colors.stageMuted}
              accent={colors.accentBright}
            />
          </View>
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
      backgroundColor: colors.stageBg,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      padding: space.xl,
      gap: space.md,
      alignItems: 'center',
    },
    stageHeader: {
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    stageKicker: { color: colors.stageMuted },
    topPrize: {
      color: colors.accentBright,
      fontFamily: fonts.ui,
      fontVariant: ['tabular-nums'],
    },
    wheelWrap: {
      alignSelf: 'center',
      width: SIZE,
      height: SIZE + space.sm,
      marginTop: space.xs,
    },
    wheel: { width: SIZE, height: SIZE, marginTop: space.sm },
    pointer: {
      position: 'absolute',
      top: 0,
      left: CENTER - 10,
      zIndex: 5,
    },
    hub: {
      position: 'absolute',
      top: CENTER + space.sm - 24,
      left: CENTER - 24,
      width: 48,
      height: 48,
      borderRadius: radius.pill,
      backgroundColor: colors.stageBg,
      borderWidth: 2,
      borderColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    errorCard: { borderColor: colors.negativeBorder, gap: space.md },
    errorText: { color: colors.negative },
  });
