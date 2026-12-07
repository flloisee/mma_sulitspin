import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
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
import { Button, Card, Text } from '../../src/components/ui';
import {
  beginnerBestChance,
  SLOT_SYMBOLS,
  type SlotSymbolId,
} from '../../src/games/config';
import { randomSlotSymbol, spinSlots } from '../../src/games/slots';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount, useTheme } from '../../src/hooks';
import { DURATION, EASE_OUT } from '../../src/motion';
import { useStore, type Txn } from '../../src/store';
import { fonts, radius, space, type ThemeColors } from '../../src/theme';

const INITIAL: [SlotSymbolId, SlotSymbolId, SlotSymbolId] = [
  'cherry',
  'lemon',
  'bell',
];

const SLOT_ICONS: Record<
  SlotSymbolId,
  ComponentProps<typeof MaterialCommunityIcons>['name']
> = {
  cherry: 'fruit-cherries',
  lemon: 'fruit-citrus',
  bell: 'bell',
  diamond: 'diamond-stone',
  seven: 'numeric-7-circle',
};

function symbol(id: SlotSymbolId) {
  return SLOT_SYMBOLS.find((item) => item.id === id) ?? SLOT_SYMBOLS[0]!;
}

function ReelCell({
  id,
  index,
  lockPulse,
  winning,
  styles,
}: {
  id: SlotSymbolId;
  index: number;
  lockPulse: number;
  winning: boolean;
  styles: ReturnType<typeof makeStyles>;
}) {
  const reduced = useReducedMotion();
  const offset = useSharedValue(0);
  const item = symbol(id);

  useEffect(() => {
    if (lockPulse === 0 || reduced) return;
    offset.set(-8);
    offset.set(withTiming(0, { duration: DURATION.state, easing: EASE_OUT }));
  }, [lockPulse, reduced, offset]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.get() }],
  }));

  return (
    <View
      style={[styles.reel, winning && styles.reelWin]}
      accessibilityLabel={`Reel ${index + 1}: ${item.label}`}
    >
      <Animated.View style={[styles.reelInner, animStyle]}>
        <MaterialCommunityIcons
          name={SLOT_ICONS[id]}
          size={40}
          color={item.color}
        />
        <Text variant="caption" style={styles.reelLabel}>
          {item.label}
        </Text>
      </Animated.View>
    </View>
  );
}

export default function Slots() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [stake, setStake] = useState(10);
  const [busy, setBusy] = useState(false);
  const [reels, setReels] =
    useState<[SlotSymbolId, SlotSymbolId, SlotSymbolId]>(INITIAL);
  const [pulses, setPulses] = useState<[number, number, number]>([0, 0, 0]);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<{ message: string; deposit: boolean } | null>(null);
  const reduced = useReducedMotion();
  const timers = useGameTimers();
  useSettleOnUnmount('slots');

  const finish = (id: string) => {
    const txn = useStore.getState().finishRound(id);
    setResult(txn);
    setBusy(false);
    if (txn.payout > 0) haptic('success');
    if (txn.payout >= txn.stake * 10) setShowWin(true);
  };

  const spin = () => {
    if (busy) return;
    const bestChance = beginnerBestChance(useStore.getState().wallet.roundsPlayed);
    const outcome = spinSlots(Math.random, bestChance);
    const payout = Math.floor(stake * outcome.multiplier);
    const begun = useStore.getState().beginRound({ game: 'slots', stake, payout });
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
      setReels(outcome.symbols);
      timers.setTimeoutSafe(() => finish(begun.id), 220);
      return;
    }

    let locked = 0;
    timers.setIntervalSafe(() => {
      setReels((current) => {
        const next: [SlotSymbolId, SlotSymbolId, SlotSymbolId] = [...current];
        for (let i = locked; i < 3; i += 1) next[i] = randomSlotSymbol(Math.random);
        return next;
      });
    }, 70);

    const stops = [840, 1280, 1720];
    outcome.symbols.forEach((id, index) => {
      timers.setTimeoutSafe(() => {
        locked = index + 1;
        setReels((current) => {
          const next: [SlotSymbolId, SlotSymbolId, SlotSymbolId] = [...current];
          next[index] = id;
          return next;
        });
        setPulses((current) => {
          const next: [number, number, number] = [...current];
          next[index] = next[index]! + 1;
          return next;
        });
        haptic('selection');
        if (index === 2) {
          timers.clearIntervalSafe();
          timers.setTimeoutSafe(() => finish(begun.id), 240);
        }
      }, stops[index]!);
    });
  };

  const winning = (result?.payout ?? 0) > 0;

  return (
    <GameShell
      game="slots"
      title="Sulit Slots"
      stake={stake}
      onStake={setStake}
      busy={busy}
      actionLabel={busy ? 'Spinning…' : 'Spin reels'}
      onAction={spin}
      result={result}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.cabinet}>
        <View style={styles.cabinetHead}>
          <Text variant="caption" style={styles.marqueeTitle}>
            Triple 777 jackpot
          </Text>
          <Text variant="caption" style={styles.marqueeMult}>
            250x
          </Text>
        </View>

        <View style={styles.reelBay}>
          <View
            pointerEvents="none"
            style={[styles.payline, winning && styles.paylineWin]}
          />
          <View style={styles.reels}>
            {reels.map((id, index) => (
              <ReelCell
                key={index}
                id={id}
                index={index}
                lockPulse={pulses[index]!}
                winning={winning}
                styles={styles}
              />
            ))}
          </View>
        </View>

        <View style={styles.paytable}>
          {SLOT_SYMBOLS.map((item) => (
            <View key={item.id} style={styles.payCell}>
              <MaterialCommunityIcons
                name={SLOT_ICONS[item.id]}
                size={16}
                color={item.color}
              />
              <Text variant="caption" style={styles.payMult}>
                {item.payout}x
              </Text>
            </View>
          ))}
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
    cabinet: {
      backgroundColor: colors.stageBg,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      padding: space.xl,
      gap: space.md,
    },
    cabinetHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    marqueeTitle: { color: colors.stageMuted },
    marqueeMult: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
    reelBay: {
      backgroundColor: colors.stageSurface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      padding: space.md,
      justifyContent: 'center',
    },
    payline: {
      position: 'absolute',
      left: space.xs,
      right: space.xs,
      height: 1,
      backgroundColor: colors.accentBorder,
      zIndex: 1,
    },
    paylineWin: {
      height: 2,
      backgroundColor: colors.accentBright,
    },
    reels: { flexDirection: 'row', gap: space.sm, justifyContent: 'center', zIndex: 2 },
    reel: {
      flex: 1,
      height: 112,
      borderRadius: radius.sm,
      backgroundColor: colors.stageBg,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    reelInner: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.xs,
    },
    reelWin: {
      borderColor: colors.accentBright,
      borderWidth: 1.5,
    },
    reelLabel: { color: colors.stageMuted },
    paytable: {
      flexDirection: 'row',
      gap: space.xs,
    },
    payCell: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.xs,
      paddingVertical: space.sm,
      borderRadius: radius.sm,
      backgroundColor: colors.stageSurface,
      borderWidth: 1,
      borderColor: colors.stageHairline,
    },
    payMult: {
      color: colors.stageText,
      fontVariant: ['tabular-nums'],
    },
    errorCard: { borderColor: colors.negativeBorder, gap: space.md },
    errorText: { color: colors.negative },
  });
