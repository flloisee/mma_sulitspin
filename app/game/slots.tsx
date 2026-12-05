import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useReducedMotion } from 'react-native-reanimated';
import { GameShell } from '../../src/components/GameShell';
import { WinOverlay } from '../../src/components/WinOverlay';
import { Button, Card, Text } from '../../src/components/ui';
import { beginnerBestChance, SLOT_SYMBOLS, type SlotSymbolId } from '../../src/games/config';
import { randomSlotSymbol, spinSlots } from '../../src/games/slots';
import { haptic } from '../../src/haptics';
import { useGameTimers, useSettleOnUnmount } from '../../src/hooks';
import { useStore, type Txn } from '../../src/store';
import { colors, radius } from '../../src/theme';

const INITIAL: [SlotSymbolId, SlotSymbolId, SlotSymbolId] = ['cherry', 'lemon', 'bell'];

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

export default function Slots() {
  const [stake, setStake] = useState(10);
  const [busy, setBusy] = useState(false);
  const [reels, setReels] = useState<[SlotSymbolId, SlotSymbolId, SlotSymbolId]>(INITIAL);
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
          ? { message: 'Not enough balance for this bet.', deposit: true }
          : { message: 'Invalid bet. Adjust the stake.', deposit: false },
      );
      return;
    }

    setError(null);
    setBusy(true);
    setResult(null);
    setShowWin(false);

    if (reduced) {
      setReels(outcome.symbols);
      timers.setTimeoutSafe(() => finish(begun.id), 250);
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

    const stops = [900, 1400, 1900];
    outcome.symbols.forEach((id, index) => {
      timers.setTimeoutSafe(() => {
        locked = index + 1;
        setReels((current) => {
          const next: [SlotSymbolId, SlotSymbolId, SlotSymbolId] = [...current];
          next[index] = id;
          return next;
        });
        haptic('selection');
        if (index === 2) {
          timers.clearIntervalSafe();
          timers.setTimeoutSafe(() => finish(begun.id), 250);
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
      actionLabel={busy ? 'Spinning...' : 'Spin reels'}
      onAction={spin}
      result={result}
      overlay={
        showWin && result ? (
          <WinOverlay txn={result} onClose={() => setShowWin(false)} />
        ) : undefined
      }
    >
      <View style={styles.machine}>
        <View style={styles.reels}>
          {reels.map((id, index) => {
            const item = symbol(id);
            return (
              <View
                key={index}
                style={[styles.reel, winning && styles.reelWin]}
                accessibilityLabel={`Reel ${index + 1}: ${item.label}`}
              >
                <MaterialCommunityIcons
                  name={SLOT_ICONS[id]}
                  size={44}
                  color={item.color}
                />
              </View>
            );
          })}
        </View>
        <Text variant="caption" style={styles.caption}>
          3 reels, 1 payline, only matching triples win
        </Text>
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <Text variant="caption" style={styles.errorText}>
            {error.message}
          </Text>
          {error.deposit ? (
            <Button
              title="Deposit"
              variant="ghost"
              onPress={() => router.push('/deposit')}
            />
          ) : null}
        </Card>
      ) : null}
    </GameShell>
  );
}

const styles = StyleSheet.create({
  machine: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: 16,
    gap: 12,
  },
  reels: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  reel: {
    flex: 1,
    aspectRatio: 0.86,
    maxHeight: 130,
    borderRadius: radius.md,
    backgroundColor: colors.elevated,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelWin: { borderColor: colors.gold, backgroundColor: '#2B2410' },
  caption: { color: colors.muted, textAlign: 'center' },
  errorCard: { borderColor: 'rgba(255,107,107,0.4)', gap: 10 },
  errorText: { color: colors.coral },
});
