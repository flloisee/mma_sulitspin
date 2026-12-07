import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { bonusAmount, nextBonusStreak } from '../../src/bonus';
import { BalancePill } from '../../src/components/BalancePill';
import { BrandMark } from '../../src/components/BrandMark';
import { GameCard } from '../../src/components/GameCard';
import {
  Button,
  Card,
  PressableScale,
  Screen,
  SectionHeader,
  Text,
} from '../../src/components/ui';
import { peso, signedPeso } from '../../src/format';
import { DAILY_BONUS, GAME_CONFIG } from '../../src/games/config';
import { haptic } from '../../src/haptics';
import { useJackpot, useTheme } from '../../src/hooks';
import { txnTitle } from '../../src/labels';
import { useStore } from '../../src/store';
import { fonts, radius, space, type ThemeColors } from '../../src/theme';
import { localDateKey } from '../../src/time';

const RECENT_WINS = [
  { player: '0917***4821', amount: 4250, game: 'Sulit Slots' },
  { player: '0928***1904', amount: 1800, game: 'Sulit Wheel' },
  { player: '0995***7312', amount: 3600, game: 'Crash' },
  { player: '0915***6049', amount: 960, game: 'Perya Color' },
  { player: '0966***2280', amount: 5500, game: 'Sulit Slots' },
] as const;

export default function Lobby() {
  const wallet = useStore((state) => state.wallet);
  const ledger = useStore((state) => state.ledger);
  const claimDailyBonus = useStore((state) => state.claimDailyBonus);
  const jackpot = useJackpot();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [message, setMessage] = useState<string | null>(null);
  const [tickerIndex, setTickerIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setTickerIndex((i) => (i + 1) % RECENT_WINS.length);
    }, 3600);
    return () => clearInterval(id);
  }, []);

  const winner = RECENT_WINS[tickerIndex]!;
  const claimedToday = wallet.lastBonusKey === localDateKey(Date.now());
  const nextStreak = nextBonusStreak(wallet.lastBonusKey, wallet.bonusStreak);
  const nextAmount = bonusAmount(nextStreak);

  const claim = () => {
    const result = claimDailyBonus();
    if (result.amount > 0) {
      haptic('success');
      setMessage(`${peso(result.amount)} credited · Day ${result.streak}`);
    } else {
      haptic('error');
      setMessage('Already claimed today');
    }
  };

  return (
    <Screen>
      <View style={styles.top}>
        <View style={styles.brand}>
          <BrandMark size={24} color={colors.text} accent={colors.accent} />
          <Text variant="title" style={styles.brandTitle}>
            SulitSpin
          </Text>
        </View>
        <BalancePill />
      </View>

      <View style={styles.jackpotCard}>
        <View style={styles.jackpotHead}>
          <Text variant="caption" style={styles.jackpotKicker}>
            Grand jackpot pool
          </Text>
          <PressableScale
            scaleTo={0.96}
            accessibilityRole="button"
            accessibilityLabel="Cash in"
            onPress={() => {
              haptic('light');
              router.push('/deposit');
            }}
            style={styles.cashInChip}
          >
            <Text variant="caption" style={styles.cashInText}>
              Cash in
            </Text>
          </PressableScale>
        </View>
        <Text variant="display" style={styles.jackpotValue}>
          {peso(jackpot)}
        </Text>
        <View style={styles.ticker}>
          <View style={styles.tickerDot} />
          <Text variant="caption" style={styles.tickerText} numberOfLines={1}>
            {winner.player} won{' '}
            <Text variant="caption" style={styles.tickerAmount}>
              {peso(winner.amount)}
            </Text>{' '}
            on {winner.game}
          </Text>
        </View>
      </View>

      <Card style={styles.daily}>
        <View style={styles.dailyHead}>
          <View style={styles.dailyCopy}>
            <Text variant="caption" style={styles.accentLabel}>
              Daily streak
            </Text>
            <Text variant="heading">
              {claimedToday
                ? `Day ${wallet.bonusStreak} claimed`
                : `Day ${nextStreak} · ${peso(nextAmount)}`}
            </Text>
          </View>
          <Button
            title={claimedToday ? 'Claimed' : 'Claim'}
            onPress={claim}
            disabled={claimedToday}
            style={styles.claimButton}
          />
        </View>
        <View style={styles.days}>
          {DAILY_BONUS.map((amount, index) => {
            const done =
              index < (claimedToday ? wallet.bonusStreak : nextStreak - 1);
            const next = index === nextStreak - 1 && !claimedToday;
            return (
              <View
                key={amount}
                style={[
                  styles.dayCell,
                  done && styles.dayDone,
                  next && styles.dayNext,
                ]}
              >
                <Text
                  variant="caption"
                  style={[styles.dayNum, done && styles.dayDoneText]}
                >
                  D{index + 1}
                </Text>
                <Text
                  variant="caption"
                  style={[
                    styles.dayAmt,
                    next && styles.dayNextText,
                    done && styles.dayDoneText,
                  ]}
                >
                  {amount}
                </Text>
              </View>
            );
          })}
        </View>
        {message ? (
          <Text variant="caption" style={styles.accentLabel}>
            {message}
          </Text>
        ) : null}
      </Card>

      <View style={styles.section}>
        <SectionHeader
          title="Tables"
          action={
            <Text
              variant="label"
              style={styles.link}
              accessibilityRole="button"
              accessibilityLabel="See all games"
              onPress={() => router.push('/(tabs)/games')}
            >
              All games
            </Text>
          }
        />

        <View style={styles.gamesStack}>
          <GameCard game={GAME_CONFIG.wheel} featured />
          <View style={styles.row}>
            <GameCard game={GAME_CONFIG.slots} />
            <GameCard game={GAME_CONFIG.color} />
          </View>
          <View style={styles.row}>
            <GameCard game={GAME_CONFIG.crash} />
            <GameCard game={GAME_CONFIG.coinflip} />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Recent activity" />
        <Card style={styles.activity}>
          {ledger.length === 0 ? (
            <Text variant="caption" style={styles.emptyActivity}>
              No rounds yet · Pick any table to begin
            </Text>
          ) : (
            ledger.slice(0, 5).map((txn, index) => (
              <View
                key={txn.id}
                style={[styles.txnRow, index > 0 && styles.txnDivider]}
              >
                <View style={styles.txnCopy}>
                  <Text variant="label">{txnTitle(txn)}</Text>
                  <Text variant="caption" style={styles.muted}>
                    {new Date(txn.at).toLocaleTimeString('en-PH', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
                <Text
                  variant="label"
                  style={[
                    styles.txnAmount,
                    {
                      color:
                        txn.amount >= 0 ? colors.positive : colors.negative,
                    },
                  ]}
                >
                  {signedPeso(txn.amount)}
                </Text>
              </View>
            ))
          )}
        </Card>
      </View>
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.md,
    },
    brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    brandTitle: { color: colors.text },
    muted: { color: colors.muted },
    accentLabel: { color: colors.accentText, fontFamily: fonts.ui },
    jackpotCard: {
      backgroundColor: colors.stageBg,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      padding: space.xl,
      gap: space.md,
    },
    jackpotHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
    },
    jackpotKicker: { color: colors.stageMuted },
    cashInChip: {
      paddingHorizontal: space.md,
      paddingVertical: space.xs,
      borderRadius: radius.sm,
      backgroundColor: colors.accent,
    },
    cashInText: {
      color: colors.onAccent,
      fontFamily: fonts.uiBold,
    },
    jackpotValue: {
      color: colors.accentBright,
      fontFamily: fonts.display,
      fontSize: 36,
      lineHeight: 42,
      letterSpacing: -0.6,
      fontVariant: ['tabular-nums'],
    },
    ticker: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      paddingTop: space.md,
      borderTopWidth: 1,
      borderTopColor: colors.stageHairline,
    },
    tickerDot: {
      width: 6,
      height: 6,
      borderRadius: radius.pill,
      backgroundColor: colors.accent,
    },
    tickerText: { flex: 1, color: colors.stageMuted },
    tickerAmount: {
      color: colors.stageText,
      fontFamily: fonts.ui,
      fontVariant: ['tabular-nums'],
    },
    daily: { gap: space.md },
    dailyHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    dailyCopy: { flex: 1, gap: space.xs },
    claimButton: { minHeight: 40, paddingHorizontal: space.lg },
    days: { flexDirection: 'row', gap: space.xs },
    dayCell: {
      flex: 1,
      paddingVertical: space.sm,
      borderRadius: radius.sm,
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.hairline,
      alignItems: 'center',
      gap: space.xs,
    },
    dayDone: {
      backgroundColor: colors.actionBg,
      borderColor: colors.actionBg,
    },
    dayNext: {
      borderColor: colors.accentBorder,
      backgroundColor: colors.accentSoft,
    },
    dayNum: { color: colors.muted, fontSize: 12, lineHeight: 16 },
    dayAmt: {
      color: colors.secondary,
      fontSize: 12,
      lineHeight: 16,
      fontFamily: fonts.ui,
      fontVariant: ['tabular-nums'],
    },
    dayNextText: { color: colors.accentText, fontFamily: fonts.uiBold },
    dayDoneText: { color: colors.actionText },
    section: { gap: space.md },
    link: { color: colors.accentText },
    gamesStack: { gap: space.md },
    row: { flexDirection: 'row', gap: space.md },
    activity: { paddingVertical: space.xs },
    emptyActivity: {
      color: colors.muted,
      paddingVertical: space.md,
    },
    txnRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: space.md,
      gap: space.md,
    },
    txnDivider: {
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
    },
    txnCopy: { flex: 1, gap: space.xs },
    txnAmount: {
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
  });
