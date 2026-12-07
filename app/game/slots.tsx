import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { GameShell, type GameError } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Text } from '../../src/components/ui';
import {
  beginnerBestChance,
  SLOT_SYMBOLS,
  type SlotSymbolId,
} from '../../src/games/config';
import { randomSlotSymbol, spinSlots } from '../../src/games/slots';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount, useTheme } from '../../src/hooks';
import { DURATION, EASE_OUT, SPRING } from '../../src/motion';
import { useStore, type Txn } from '../../src/store';
import {
  elevation,
  fonts,
  radius,
  space,
  type ThemeColors,
} from '../../src/theme';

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
  spinning,
  lockPulse,
  winning,
  styles,
}: {
  id: SlotSymbolId;
  index: number;
  spinning: boolean;
  lockPulse: number;
  winning: boolean;
  styles: ReturnType<typeof makeStyles>;
}) {
  const reduced = useReducedMotion();
  const offset = useSharedValue(0);
  const opacity = useSharedValue(1);
  const item = symbol(id);

  useEffect(() => {
    opacity.set(
      withTiming(spinning ? 0.65 : 1, {
        duration: DURATION.press,
        easing: EASE_OUT,
      }),
    );
  }, [spinning, opacity]);

  useEffect(() => {
    if (lockPulse === 0 || reduced) return;
    offset.set(-16);
    offset.set(withSpring(0, SPRING.reel));
  }, [lockPulse, reduced, offset]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: offset.get() }],
  }));

  return (
    <View
      style={[styles.reel, winning && styles.reelWin]}
      accessibilityLabel={`Reel ${index + 1}: ${item.label}`}
    >
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(0,0,0,0.52)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.52)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View style={[styles.reelInner, animStyle]}>
        <MaterialCommunityIcons
          name={SLOT_ICONS[id]}
          size={42}
          color={item.color}
        />
        <Text variant="micro" style={styles.reelLabel}>
          {item.label}
        </Text>
      </Animated.View>
    </View>
  );
}

export default function Slots() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const [stake, setStake] = useState(10);
  const [busy, setBusy] = useState(false);
  const [lockedCount, setLockedCount] = useState(3);
  const [reels, setReels] =
    useState<[SlotSymbolId, SlotSymbolId, SlotSymbolId]>(INITIAL);
  const [pulses, setPulses] = useState<[number, number, number]>([0, 0, 0]);
  const [result, setResult] = useState<Txn | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [error, setError] = useState<GameError | null>(null);
  const reduced = useReducedMotion();
  const timers = useGameTimers();
  useSettleOnUnmount('slots');

  const finish = (id: string) => {
    const txn = useStore.getState().finishRound(id);
    setResult(txn);
    setBusy(false);
    setLockedCount(3);
    if (txn.payout > 0) haptic('success');
    if (txn.payout >= txn.stake * 10) setShowWin(true);
  };

  const spin = () => {
    if (busy) return;
    const bestChance = beginnerBestChance(
      useStore.getState().wallet.roundsPlayed,
    );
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
    setLockedCount(0);
    setResult(null);
    setShowWin(false);
    haptic('light');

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
    }, 65);

    const stops = [760, 1180, 1600];
    outcome.symbols.forEach((id, index) => {
      timers.setTimeoutSafe(() => {
        locked = index + 1;
        setLockedCount(locked);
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
        haptic(index === 2 ? 'medium' : 'selection');
        if (index === 2) {
          timers.clearIntervalSafe();
          timers.setTimeoutSafe(() => finish(begun.id), 220);
        }
      }, stops[index]!);
    });
  };

  const winning = (result?.payout ?? 0) > 0;
  const winSymbol = winning ? reels[0] : null;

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
      error={error}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.cabinet}>
        <LinearGradient
          colors={[colors.stageSurface, colors.stageBg, colors.stageDeep]}
          locations={[0, 0.45, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.cabinetHead}>
          <Text variant="caption" style={styles.marqueeTitle}>
            Triple 777 jackpot
          </Text>
          <View style={styles.marqueeBadge}>
            <Text variant="micro" style={styles.marqueeMult}>
              250x
            </Text>
          </View>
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
                spinning={busy && index >= lockedCount}
                lockPulse={pulses[index]!}
                winning={winning}
                styles={styles}
              />
            ))}
          </View>
        </View>

        <View style={styles.paytable}>
          {SLOT_SYMBOLS.map((item) => {
            const hit = winSymbol === item.id;
            return (
              <View
                key={item.id}
                style={[styles.payCell, hit && styles.payCellHit]}
              >
                <MaterialCommunityIcons
                  name={SLOT_ICONS[item.id]}
                  size={16}
                  color={item.color}
                />
                <Text
                  variant="micro"
                  style={[styles.payMult, hit && styles.payMultHit]}
                >
                  {item.payout}x
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </GameShell>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    cabinet: {
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      borderTopColor: colors.stageHighlight,
      padding: space.xl,
      gap: space.md,
      overflow: 'hidden',
      ...elevation('stage', isDark),
    },
    cabinetHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    marqueeTitle: { color: colors.stageMuted },
    marqueeBadge: {
      paddingHorizontal: space.sm + 2,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      borderWidth: 1,
      borderColor: colors.accentBorder,
    },
    marqueeMult: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
    reelBay: {
      backgroundColor: '#0D0C0A',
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
    reels: {
      flexDirection: 'row',
      gap: space.sm,
      justifyContent: 'center',
      zIndex: 2,
    },
    reel: {
      flex: 1,
      height: 118,
      borderRadius: radius.sm,
      backgroundColor: colors.stageSurface,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    reelInner: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    reelWin: {
      borderColor: colors.accentBright,
      borderWidth: 1.5,
    },
    reelLabel: { color: colors.stageMuted },
    paytable: {
      flexDirection: 'row',
      gap: 6,
    },
    payCell: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingVertical: space.sm,
      borderRadius: radius.sm,
      backgroundColor: colors.stageSurface,
      borderWidth: 1,
      borderColor: colors.stageHairline,
    },
    payCellHit: {
      borderColor: colors.accentBright,
      backgroundColor: colors.accentSoft,
    },
    payMult: {
      color: colors.stageText,
      fontVariant: ['tabular-nums'],
    },
    payMultHit: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
    },
  });
