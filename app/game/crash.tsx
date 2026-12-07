import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { GameShell } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Button, Card, Text } from '../../src/components/ui';
import { peso } from '../../src/format';
import { beginnerBestChance } from '../../src/games/config';
import {
  hasCrashed,
  multiplierAt,
  sampleCrashPoint,
} from '../../src/games/crash';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount, useTheme } from '../../src/hooks';
import { useStore, type Txn } from '../../src/store';
import { fonts, radius, space, type ThemeColors } from '../../src/theme';

interface Round {
  id: string;
  stake: number;
  startedAt: number;
  point: number;
}

const CHART_W = 300;
const CHART_H = 152;
const PAD = 12;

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
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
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

    timers.setIntervalSafe(() => {
      const current = round.current;
      if (!current) return;
      const elapsed = Date.now() - current.startedAt;
      const value = multiplierAt(elapsed, current.point);
      setMultiplier(value);
      if (hasCrashed(elapsed, current.point)) crashNow();
    }, 60);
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
  const cashedOut = result?.game === 'crash' && result.payout > 0;
  const livePayout = Math.floor(stake * multiplier);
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
      actionVariant={busy ? 'crimson' : 'accent'}
      onAction={busy ? cashOut : start}
      actionLoading={false}
      result={result}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={[styles.stage, bust && styles.stageBust]}>
        <View style={styles.stageTop}>
          <Text variant="caption" style={styles.statusText}>
            {busy
              ? 'Climbing'
              : bust
                ? 'Crashed'
                : cashedOut
                  ? 'Cashed out'
                  : 'Ready'}
          </Text>
          <Text variant="caption" style={styles.capText}>
            Max 50x
          </Text>
        </View>

        <View style={styles.chartWrap}>
          <Svg width="100%" height={CHART_H} viewBox={`0 0 ${CHART_W} ${CHART_H}`}>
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
            <Path
              d={curve.area}
              fill={
                bust
                  ? 'rgba(229,88,79,0.16)'
                  : busy
                    ? 'rgba(76,195,138,0.16)'
                    : 'rgba(229,169,36,0.12)'
              }
            />
            <Path
              d={curve.line}
              fill="none"
              stroke={strokeColor}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <Circle cx={curve.endX} cy={curve.endY} r={4.5} fill={strokeColor} />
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
                ? `Current payout ${peso(livePayout)}`
                : bust
                  ? 'Round busted'
                  : cashedOut
                    ? `Paid ${peso(result.payout)}`
                    : 'Place bet to launch'}
            </Text>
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
    },
    stageBust: {
      borderColor: colors.negativeBorder,
    },
    stageTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    statusText: { color: colors.stageText },
    capText: {
      color: colors.stageMuted,
      fontVariant: ['tabular-nums'],
    },
    chartWrap: {
      height: CHART_H,
      borderRadius: radius.md,
      backgroundColor: colors.stageSurface,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      overflow: 'hidden',
      justifyContent: 'center',
    },
    readoutOverlay: {
      position: 'absolute',
      left: space.lg,
      top: space.lg,
      gap: space.xs,
    },
    value: {
      fontFamily: fonts.display,
      fontSize: 44,
      lineHeight: 50,
      letterSpacing: -0.8,
      fontVariant: ['tabular-nums'],
    },
    subReadout: {
      color: colors.stageMuted,
      fontVariant: ['tabular-nums'],
    },
    errorCard: { borderColor: colors.negativeBorder, gap: space.md },
    errorText: { color: colors.negative },
  });
