import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { BrandMark } from '../../src/components/BrandMark';
import { GameShell, type GameError } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Text } from '../../src/components/ui';
import { multiplierText } from '../../src/format';
import { beginnerBestChance, WHEEL_SEGMENTS } from '../../src/games/config';
import { spinWheel } from '../../src/games/wheel';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount, useTheme } from '../../src/hooks';
import { EASE_OUT, SPRING } from '../../src/motion';
import { useStore, type Txn } from '../../src/store';
import {
  elevation,
  fonts,
  radius,
  space,
  type ThemeColors,
} from '../../src/theme';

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
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const [stake, setStake] = useState(10);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<GameError | null>(null);
  const rotation = useSharedValue(0);
  const pointerTilt = useSharedValue(0);
  const isSpinning = useSharedValue(false);
  const lastTickAt = useRef(0);
  const reduced = useReducedMotion();
  const timers = useGameTimers();
  useSettleOnUnmount('wheel');

  const tickPeg = useCallback(() => {
    const now = Date.now();
    if (now - lastTickAt.current < 55) return;
    lastTickAt.current = now;
    haptic('selection');
  }, []);

  // Fire peg deflection + haptic on the exact frame a wheel peg passes the pointer.
  useAnimatedReaction(
    () => Math.floor(rotation.get() / STEP),
    (current, previous) => {
      if (!isSpinning.get() || previous === null || current === previous) {
        return;
      }
      pointerTilt.set(
        withSequence(
          withTiming(-16, { duration: 40, easing: EASE_OUT }),
          withSpring(0, SPRING.reel),
        ),
      );
      scheduleOnRN(tickPeg);
    },
  );

  const rotationStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.get()}deg` }],
  }));

  const pointerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${pointerTilt.get()}deg` }],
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
    const bestChance = beginnerBestChance(
      useStore.getState().wallet.roundsPlayed,
    );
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
    haptic('light');

    const center = -90 + (outcome.index + 0.5) * STEP;
    const desired = (((-90 - center) % 360) + 360) % 360;
    const current = (((rotation.get() % 360) + 360) % 360);
    const delta = (desired - current + 360) % 360;
    const duration = reduced ? 0 : 3400;
    isSpinning.set(!reduced);
    rotation.set(
      withTiming(rotation.get() + 360 * 5 + delta, {
        duration,
        easing: EASE_OUT,
      }),
    );

    timers.setTimeoutSafe(() => {
      isSpinning.set(false);
      const txn = useStore.getState().finishRound(begun.id);
      setResult(txn);
      setBusy(false);
      haptic(txn.payout > 0 ? 'success' : 'medium');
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
      error={error}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.stage}>
        <LinearGradient
          colors={[colors.stageSurface, colors.stageBg, colors.stageDeep]}
          locations={[0, 0.45, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.stageHeader}>
          <Text variant="caption" style={styles.stageKicker}>
            16-slot brass wheel
          </Text>
          <View style={styles.prizePill}>
            <Text variant="micro" style={styles.topPrize}>
              Top 50x
            </Text>
          </View>
        </View>

        <View style={styles.wheelWrap}>
          <Animated.View style={[styles.pointer, pointerStyle]}>
            <Svg width={22} height={20} viewBox="0 0 22 20">
              <Polygon
                points="11,18 2,2 20,2"
                fill={colors.accentBright}
                stroke={colors.stageBg}
                strokeWidth={1.6}
              />
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.wheel, rotationStyle]}>
            <Svg width={SIZE} height={SIZE}>
              <Circle
                cx={CENTER}
                cy={CENTER}
                r={OUTER_RIM}
                fill={colors.stageSurface}
                stroke={colors.accent}
                strokeWidth={2.2}
              />
              <Circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS + 1}
                fill="none"
                stroke={colors.stageHighlight}
                strokeWidth={1}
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
                  fontWeight="700"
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
                  fill={
                    index % 2 === 0
                      ? colors.accentBright
                      : 'rgba(244,238,228,0.48)'
                  }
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
    </GameShell>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    stage: {
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      borderTopColor: colors.stageHighlight,
      padding: space.xl,
      gap: space.md,
      alignItems: 'center',
      overflow: 'hidden',
      ...elevation('stage', isDark),
    },
    stageHeader: {
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    stageKicker: { color: colors.stageMuted },
    prizePill: {
      paddingHorizontal: space.sm + 2,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      borderWidth: 1,
      borderColor: colors.accentBorder,
    },
    topPrize: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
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
      left: CENTER - 11,
      zIndex: 5,
    },
    hub: {
      position: 'absolute',
      top: CENTER + space.sm - 26,
      left: CENTER - 26,
      width: 52,
      height: 52,
      borderRadius: radius.pill,
      backgroundColor: colors.stageBg,
      borderWidth: 2,
      borderColor: colors.accentBright,
      alignItems: 'center',
      justifyContent: 'center',
      ...elevation('floating', true),
    },
  });
