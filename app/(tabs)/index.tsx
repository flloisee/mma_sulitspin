import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { bonusAmount, nextBonusStreak } from '../../src/bonus';
import { BalancePill } from '../../src/components/BalancePill';
import { BrandMark } from '../../src/components/BrandMark';
import { GAME_ICONS, GameCard } from '../../src/components/GameCard';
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
import { DURATION, EASE_OUT } from '../../src/motion';
import { useStore, type Txn } from '../../src/store';
import {
  elevation,
  fonts,
  radius,
  space,
  type ThemeColors,
} from '../../src/theme';
import { localDateKey } from '../../src/time';

const RECENT_WINS = [
  { player: '0917***4821', amount: 4250, game: 'Sulit Slots' },
  { player: '0928***1904', amount: 1800, game: 'Sulit Wheel' },
  { player: '0995***7312', amount: 3600, game: 'Crash' },
  { player: '0915***6049', amount: 960, game: 'Perya Color' },
  { player: '0966***2280', amount: 5500, game: 'Sulit Slots' },
] as const;

function txnIcon(txn: Txn) {
  if (txn.kind === 'round' && txn.game) return GAME_ICONS[txn.game];
  if (txn.kind === 'deposit') return 'arrow-down-left';
  if (txn.kind === 'withdraw') return 'arrow-up-right';
  return 'gift-outline';
}

export default function Lobby() {
  const wallet = useStore((state) => state.wallet);
  const ledger = useStore((state) => state.ledger);
  const claimDailyBonus = useStore((state) => state.claimDailyBonus);
  const jackpot = useJackpot();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const [message, setMessage] = useState<string | null>(null);
  const [tickerIndex, setTickerIndex] = useState(0);
  const reduced = useReducedMotion();
  const tickerOpacity = useSharedValue(1);
  const tickerY = useSharedValue(0);

  useEffect(() => {
    const id = setInterval(() => {
      setTickerIndex((i) => (i + 1) % RECENT_WINS.length);
    }, 3600);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    tickerOpacity.set(0);
    tickerY.set(reduced ? 0 : 6);
    tickerOpacity.set(
      withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }),
    );
    if (!reduced) {
      tickerY.set(
        withTiming(0, { duration: DURATION.enter, easing: EASE_OUT }),
      );
    }
  }, [tickerIndex, reduced, tickerOpacity, tickerY]);

  const tickerAnim = useAnimatedStyle(() => ({
    opacity: tickerOpacity.get(),
    transform: [{ translateY: tickerY.get() }],
  }));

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
          <BrandMark size={26} color={colors.text} accent={colors.accent} />
          <Text variant="title" style={styles.brandTitle}>
            SulitSpin
          </Text>
        </View>
        <BalancePill />
      </View>

      <View style={styles.jackpotCard}>
        <LinearGradient
          colors={[colors.stageSurface, colors.stageBg, colors.stageDeep]}
          locations={[0, 0.48, 1]}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.jackpotHead}>
          <View style={styles.liveRow}>
            <View style={styles.liveDot} />
            <Text variant="caption" style={styles.jackpotKicker}>
              Grand jackpot pool
            </Text>
          </View>
          <PressableScale
            scaleTo={0.95}
            accessibilityRole="button"
            accessibilityLabel="Cash in"
            hitSlop={6}
            onPress={() => {
              haptic('light');
              router.push('/deposit');
            }}
            style={styles.cashInChip}
          >
            <MaterialCommunityIcons
              name="plus"
              size={14}
              color={colors.onAccent}
            />
            <Text variant="micro" style={styles.cashInText}>
              Cash in
            </Text>
          </PressableScale>
        </View>

        <Text variant="hero" style={styles.jackpotValue}>
          {peso(jackpot)}
        </Text>

        <View style={styles.ticker}>
          <Animated.View style={[styles.tickerInner, tickerAnim]}>
            <View style={styles.tickerDot} />
            <Text variant="caption" style={styles.tickerText} numberOfLines={1}>
              {winner.player} won{' '}
              <Text variant="caption" style={styles.tickerAmount}>
                {peso(winner.amount)}
              </Text>{' '}
              on {winner.game}
            </Text>
          </Animated.View>
        </View>
      </View>

      <Card style={styles.daily}>
        <View style={styles.dailyHead}>
          <View style={styles.dailyCopy}>
            <Text variant="micro" style={styles.accentLabel}>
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
            variant={claimedToday ? 'ghost' : 'primary'}
            size="sm"
            onPress={claim}
            disabled={claimedToday}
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
                {done ? (
                  <MaterialCommunityIcons
                    name="check"
                    size={13}
                    color={colors.actionText}
                  />
                ) : (
                  <Text
                    variant="micro"
                    style={[styles.dayNum, next && styles.dayNextText]}
                  >
                    D{index + 1}
                  </Text>
                )}
                <Text
                  variant="micro"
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
          <View style={styles.claimFeedback}>
            <MaterialCommunityIcons
              name="check-circle"
              size={14}
              color={colors.positive}
            />
            <Text variant="caption" style={styles.claimFeedbackText}>
              {message}
            </Text>
          </View>
        ) : null}
      </Card>

      <View style={styles.section}>
        <SectionHeader
          title="Tables"
          action={
            <PressableScale
              scaleTo={0.96}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="See all tables"
              onPress={() => {
                haptic('selection');
                router.push('/(tabs)/games');
              }}
              style={styles.linkHit}
            >
              <Text variant="label" style={styles.link}>
                All tables
              </Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={16}
                color={colors.accentText}
              />
            </PressableScale>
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
        <SectionHeader
          title="Recent activity"
          action={
            ledger.length > 0 ? (
              <PressableScale
                scaleTo={0.96}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="View full wallet history"
                onPress={() => {
                  haptic('selection');
                  router.push('/(tabs)/wallet');
                }}
                style={styles.linkHit}
              >
                <Text variant="label" style={styles.link}>
                  History
                </Text>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={16}
                  color={colors.accentText}
                />
              </PressableScale>
            ) : undefined
          }
        />
        <Card style={styles.activity}>
          {ledger.length === 0 ? (
            <Text variant="caption" style={styles.emptyActivity}>
              No rounds yet · Pick any table to begin
            </Text>
          ) : (
            ledger.slice(0, 5).map((txn, index) => {
              const positive = txn.amount >= 0;
              return (
                <View
                  key={txn.id}
                  style={[styles.txnRow, index > 0 && styles.txnDivider]}
                >
                  <View
                    style={[
                      styles.txnIcon,
                      positive ? styles.txnIconPos : styles.txnIconNeutral,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={txnIcon(txn)}
                      size={17}
                      color={positive ? colors.positive : colors.secondary}
                    />
                  </View>
                  <View style={styles.txnCopy}>
                    <Text variant="label" style={styles.txnTitle}>
                      {txnTitle(txn)}
                    </Text>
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
                        color: positive ? colors.positive : colors.negative,
                      },
                    ]}
                  >
                    {signedPeso(txn.amount)}
                  </Text>
                </View>
              );
            })
          )}
        </Card>
      </View>
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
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
    accentLabel: { color: colors.accentText, fontFamily: fonts.uiBold },
    jackpotCard: {
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      borderTopColor: colors.stageHighlight,
      padding: space.xl,
      gap: space.md,
      overflow: 'hidden',
      ...elevation('stage', isDark),
    },
    jackpotHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
    },
    liveRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    liveDot: {
      width: 7,
      height: 7,
      borderRadius: radius.pill,
      backgroundColor: '#4CC38A',
    },
    jackpotKicker: { color: colors.stageMuted },
    cashInChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: space.md,
      paddingVertical: 6,
      borderRadius: radius.pill,
      backgroundColor: colors.accentBright,
    },
    cashInText: {
      color: colors.onAccent,
      fontFamily: fonts.uiBold,
    },
    jackpotValue: {
      color: colors.accentBright,
      fontSize: 38,
      lineHeight: 42,
      letterSpacing: -0.9,
      fontVariant: ['tabular-nums'],
    },
    ticker: {
      paddingTop: space.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.stageHairline,
    },
    tickerInner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    tickerDot: {
      width: 5,
      height: 5,
      borderRadius: radius.pill,
      backgroundColor: colors.accent,
    },
    tickerText: { flex: 1, color: colors.stageMuted },
    tickerAmount: {
      color: colors.stageText,
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
    daily: { gap: space.md },
    dailyHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    dailyCopy: { flex: 1, gap: 2 },
    days: { flexDirection: 'row', gap: 6 },
    dayCell: {
      flex: 1,
      paddingVertical: space.sm,
      borderRadius: radius.sm,
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.hairline,
      alignItems: 'center',
      gap: 3,
    },
    dayDone: {
      backgroundColor: colors.actionBg,
      borderColor: colors.actionBg,
    },
    dayNext: {
      borderColor: colors.accent,
      borderWidth: 1.5,
      backgroundColor: colors.accentSoft,
    },
    dayNum: { color: colors.muted },
    dayAmt: {
      color: colors.secondary,
      fontFamily: fonts.ui,
      fontVariant: ['tabular-nums'],
    },
    dayNextText: { color: colors.accentText, fontFamily: fonts.uiBold },
    dayDoneText: { color: colors.actionText },
    claimFeedback: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    claimFeedbackText: { color: colors.positive, fontFamily: fonts.ui },
    section: { gap: space.md },
    linkHit: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    link: { color: colors.accentText, fontFamily: fonts.ui },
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
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.hairline,
    },
    txnIcon: {
      width: 34,
      height: 34,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    txnIconPos: {
      backgroundColor: colors.positiveSoft,
    },
    txnIconNeutral: {
      backgroundColor: colors.elevated,
    },
    txnCopy: { flex: 1, gap: 2 },
    txnTitle: { fontFamily: fonts.ui },
    txnAmount: {
      fontFamily: fonts.display,
      fontVariant: ['tabular-nums'],
    },
  });
