import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { GameShell, type GameError } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Text } from '../../src/components/ui';
import { peso, signedPeso } from '../../src/format';
import { beginnerBestChance } from '../../src/games/config';
import {
  hasCrashed,
  multiplierAt,
  sampleCrashPoint,
} from '../../src/games/crash';
import { haptic } from '../../src/haptics';
import { useSettleOnUnmount, useTheme } from '../../src/hooks';
import { EASE_OUT } from '../../src/motion';
import { useStore, type Txn } from '../../src/store';
import {
  elevation,
  fonts,
  radius,
  space,
  type ThemeColors,
} from '../../src/theme';

interface Round {
  id: string;
  stake: number;
  startedAt: number;
  point: number;
}

const CHART_W = 300;
const CHART_H = 166;
const PAD = 14;

function buildCurve(mult: number) {
  const progress = Math.min(1, Math.log(Math.max(1, mult)) / Math.log(12));
  const endX = PAD + progress * (CHART_W - PAD * 2);
  const endY = CHART_H - PAD - Math.pow(progress, 1.35) * (CHART_H - PAD * 2);
  const ctrlX = PAD + progress * (CHART_W - PAD * 2) * 0.65;
  const ctrlY = CHART_H - PAD;
  const line = `M ${PAD} ${CHART_H - PAD} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;
  const area = `${line} L ${endX} ${CHART_H - PAD} Z`;
  return { line, area, endX, endY };
}

export default function Crash() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const [stake, setStake] = useState(20);
  const [busy, setBusy] = useState(false);
  const [multiplier, setMultiplier] = useState(1);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<GameError | null>(null);
  const round = useRef<Round | null>(null);
  const raf = useRef<number | null>(null);
  const reduced = useReducedMotion();
  const shakeX = useSharedValue(0);
  useSettleOnUnmount('crash');

  const stopLoop = () => {
    if (raf.current !== null) {
      cancelAnimationFrame(raf.current);
      raf.current = null;
    }
  };

  useEffect(() => () => stopLoop(), []);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.get() }],
  }));

  const crashNow = () => {
    const current = round.current;
    if (!current) return;
    stopLoop();
    round.current = null;
    const txn = useStore.getState().finishRound(current.id, 0);
    setResult(txn);
    setBusy(false);
    haptic('medium');
    if (!reduced) {
      shakeX.set(
        withSequence(
          withTiming(7, { duration: 40, easing: EASE_OUT }),
          withTiming(-6, { duration: 45, easing: EASE_OUT }),
          withTiming(3, { duration: 45, easing: EASE_OUT }),
          withTiming(0, { duration: 50, easing: EASE_OUT }),
        ),
      );
    }
  };

  const start = () => {
    if (busy) return;
    const bestChance = beginnerBestChance(
      useStore.getState().wallet.roundsPlayed,
    );
    const point = sampleCrashPoint(Math.random, bestChance);
    const begun = useStore.getState().beginRound({ game: 'crash', stake });
    if ('error' in begun) {
      haptic('error');
      setError(
        begun.error === 'insufficient'
          ? { message: 'Not enough balance for this stake', deposit: true }
          : { message: 'Invalid bet · Adjust the stake', deposit: false },
      );
      return;
    }

    round.current = { id: begun.id, stake, startedAt: Date.now(), point };
    setError(null);
    setResult(null);
    setShowWin(false);
    setMultiplier(1);
    setBusy(true);
    haptic('light');

    const tick = () => {
      const current = round.current;
      if (!current) return;
      const elapsed = Date.now() - current.startedAt;
      const value = multiplierAt(elapsed, current.point);
      setMultiplier(value);
      if (hasCrashed(elapsed, current.point)) {
        crashNow();
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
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
    stopLoop();
    round.current = null;
    const payout = Math.floor(current.stake * value);
    const txn = useStore.getState().finishRound(current.id, payout);
    setResult(txn);
    setBusy(false);
    setMultiplier(value);
    haptic('success');
    if (txn.payout >= txn.stake * 10) setShowWin(true);
  };

  const bust = result?.game === 'crash' && result.payout === 0;
  const cashedOut = result?.game === 'crash' && result.payout > 0;
  const livePayout = Math.floor(stake * multiplier);
  const liveProfit = livePayout - stake;
  const curve = buildCurve(multiplier);
  const strokeColor = bust
    ? '#E5584F'
    : busy
      ? '#4CC38A'
      : cashedOut
        ? colors.accentBright
        : colors.stageMuted;

  return (
    <GameShell
      game="crash"
      title="Crash"
      stake={stake}
      onStake={setStake}
      busy={busy}
      actionLabel={busy ? `Cash out ${peso(livePayout)}` : 'Place bet'}
      actionVariant={busy ? 'positive' : 'accent'}
      onAction={busy ? cashOut : start}
      actionLoading={false}
      result={result}
      error={error}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <Animated.View style={[styles.stage, bust && styles.stageBust, shakeStyle]}>
        <LinearGradient
          colors={[colors.stageSurface, colors.stageBg, colors.stageDeep]}
          locations={[0, 0.45, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.stageTop}>
          <View style={styles.statusPill}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: strokeColor },
              ]}
            />
            <Text variant="micro" style={styles.statusText}>
              {busy
                ? 'Live'
                : bust
                  ? 'Crashed'
                  : cashedOut
                    ? 'Cashed out'
                    : 'Ready'}
            </Text>
          </View>
          <Text variant="micro" style={styles.capText}>
            Max 50x
          </Text>
        </View>

        <View style={styles.chartWrap}>
          <Svg
            width="100%"
            height={CHART_H}
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          >
            <Defs>
              <SvgGradient id="crashFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
                <Stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
              </SvgGradient>
            </Defs>
            {[0.25, 0.5, 0.75, 1].map((step) => {
              const y = PAD + (1 - step) * (CHART_H - PAD * 2);
              return (
                <Line
                  key={step}
                  x1={PAD}
                  y1={y}
                  x2={CHART_W - PAD}
                  y2={y}
                  stroke={colors.stageHairline}
                  strokeWidth={1}
                />
              );
            })}
            <Path d={curve.area} fill="url(#crashFill)" />
            <Path
              d={curve.line}
              fill="none"
              stroke={strokeColor}
              strokeWidth={2.8}
              strokeLinecap="round"
            />
            {busy ? (
              <Circle
                cx={curve.endX}
                cy={curve.endY}
                r={10}
                fill={strokeColor}
                opacity={0.22}
              />
            ) : null}
            <Circle cx={curve.endX} cy={curve.endY} r={4.8} fill={strokeColor} />
          </Svg>

          <View pointerEvents="none" style={styles.readoutOverlay}>
            <Text
              style={[
                styles.value,
                {
                  color: bust
                    ? '#E5584F'
                    : busy
                      ? colors.accentBright
                      : cashedOut
                        ? '#4CC38A'
                        : colors.stageText,
                },
              ]}
            >
              {multiplier.toFixed(2)}x
            </Text>
            <Text variant="caption" style={styles.subReadout}>
              {busy
                ? `${peso(livePayout)} (${signedPeso(liveProfit)})`
                : bust
                  ? 'Round busted'
                  : cashedOut
                    ? `Paid ${peso(result.payout)}`
                    : 'Place bet to launch'}
            </Text>
          </View>
        </View>
      </Animated.View>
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
      overflow: 'hidden',
      ...elevation('stage', isDark),
    },
    stageBust: {
      borderColor: colors.negativeBorder,
    },
    stageTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: space.sm + 2,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: 'rgba(255,255,255,0.06)',
      borderWidth: 1,
      borderColor: colors.stageHairline,
    },
    statusDot: {
      width: 6,
      height: 6,
      borderRadius: radius.pill,
    },
    statusText: { color: colors.stageText, fontFamily: fonts.uiBold },
    capText: {
      color: colors.stageMuted,
      fontVariant: ['tabular-nums'],
    },
    chartWrap: {
      height: CHART_H,
      borderRadius: radius.md,
      backgroundColor: '#0D0C0A',
      borderWidth: 1,
      borderColor: colors.stageHairline,
      overflow: 'hidden',
      justifyContent: 'center',
    },
    readoutOverlay: {
      position: 'absolute',
      left: space.lg,
      top: space.md,
      gap: 2,
    },
    value: {
      fontFamily: fonts.display,
      fontSize: 44,
      lineHeight: 48,
      letterSpacing: -1,
      fontVariant: ['tabular-nums'],
    },
    subReadout: {
      color: colors.stageMuted,
      fontVariant: ['tabular-nums'],
    },
  });
