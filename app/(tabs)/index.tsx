import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { BalancePill } from '../../src/components/BalancePill';
import { GameCard } from '../../src/components/GameCard';
import { Button, Card, Screen, SectionHeader, Text } from '../../src/components/ui';
import { bonusAmount, nextBonusStreak } from '../../src/bonus';
import { peso, signedPeso } from '../../src/format';
import { DAILY_BONUS, GAME_CONFIG } from '../../src/games/config';
import { haptic } from '../../src/haptics';
import { useJackpot } from '../../src/hooks';
import { txnTitle } from '../../src/labels';
import { useStore } from '../../src/store';
import { colors, radius } from '../../src/theme';
import { localDateKey } from '../../src/time';

const PROMOS = [
  {
    title: 'Bagong player? May ₱100 ka na.',
    body: 'Welcome bonus agad pagka-register.',
  },
  {
    title: 'Daily bonus hanggang ₱150',
    body: 'Bumalik araw-araw para tumaas ang streak mo.',
  },
  {
    title: 'Community jackpot',
    body: 'Tumatakbo ang premyo habang naglalaro ang lahat.',
  },
];

export default function Lobby() {
  const wallet = useStore((state) => state.wallet);
  const ledger = useStore((state) => state.ledger);
  const claimDailyBonus = useStore((state) => state.claimDailyBonus);
  const jackpot = useJackpot();
  const [message, setMessage] = useState<string | null>(null);

  const claimedToday = wallet.lastBonusKey === localDateKey(Date.now());
  const nextStreak = nextBonusStreak(wallet.lastBonusKey, wallet.bonusStreak);
  const nextAmount = bonusAmount(nextStreak);

  const claim = () => {
    const result = claimDailyBonus();
    if (result.amount > 0) {
      haptic('success');
      setMessage(`+${peso(result.amount)} naidagdag! Day ${result.streak} streak.`);
    } else {
      haptic('error');
      setMessage('Nakuha mo na ngayong araw. Balik bukas.');
    }
  };

  return (
    <Screen>
      <View style={styles.top}>
        <View style={styles.brand}>
          <Text variant="display">SulitSpin</Text>
          <Text variant="caption" style={styles.muted}>
            Laro nang maliit. Panalo nang sulit.
          </Text>
        </View>
        <BalancePill />
      </View>

      <LinearGradient
        colors={['#2C2208', colors.surface]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.daily}
      >
        <View style={styles.dailyHead}>
          <View style={styles.dailyCopy}>
            <Text variant="label" style={styles.goldLabel}>
              DAILY BONUS
            </Text>
            <Text variant="heading">
              {claimedToday
                ? `Day ${wallet.bonusStreak} claimed`
                : `Day ${nextStreak} · ${peso(nextAmount)}`}
            </Text>
            <Text variant="caption" style={styles.muted}>
              {claimedToday
                ? 'Balik bukas para magpatuloy ang streak.'
                : 'Claim mo na ngayon, libre lang.'}
            </Text>
          </View>
          <Button
            title={claimedToday ? 'Claimed' : 'Claim'}
            onPress={claim}
            disabled={claimedToday}
            style={styles.claimButton}
          />
        </View>
        <View style={styles.dots}>
          {DAILY_BONUS.map((amount, index) => (
            <View
              key={amount}
              style={[
                styles.dot,
                index < (claimedToday ? wallet.bonusStreak : nextStreak - 1) &&
                  styles.dotDone,
                index === nextStreak - 1 && !claimedToday && styles.dotNext,
              ]}
            >
              <Text variant="caption" style={styles.dotText}>
                {index + 1}
              </Text>
            </View>
          ))}
        </View>
        {message ? (
          <Text variant="caption" style={styles.gold}>
            {message}
          </Text>
        ) : null}
      </LinearGradient>

      <LinearGradient
        colors={['#231B06', colors.surface]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.jackpot}
      >
        <View>
          <Text variant="label" style={styles.goldLabel}>
            COMMUNITY JACKPOT
          </Text>
          <Text variant="display" style={styles.jackpotValue}>
            {peso(jackpot)}
          </Text>
          <Text variant="caption" style={styles.muted}>
            Tumatakbo habang naglalaro ka.
          </Text>
        </View>
        <MaterialCommunityIcons name="cash-multiple" size={40} color={colors.gold} />
      </LinearGradient>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.promoRow}
      >
        {PROMOS.map((promo) => (
          <LinearGradient
            key={promo.title}
            colors={[colors.elevated, colors.surface]}
            style={styles.promo}
          >
            <Text variant="heading" numberOfLines={2}>
              {promo.title}
            </Text>
            <Text variant="caption" style={styles.muted} numberOfLines={2}>
              {promo.body}
            </Text>
          </LinearGradient>
        ))}
      </ScrollView>

      <SectionHeader
        title="Mga laro"
        action={
          <Text
            variant="label"
            style={styles.link}
            accessibilityRole="button"
            accessibilityLabel="See all games"
            onPress={() => router.push('/(tabs)/games')}
          >
            See all
          </Text>
        }
      />
      <View style={styles.grid}>
        {Object.values(GAME_CONFIG).map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </View>

      <SectionHeader title="Recent activity" />
      <Card style={styles.activity}>
        {ledger.length === 0 ? (
          <Text variant="caption" style={styles.muted}>
            Wala pang activity. Maglaro para may record.
          </Text>
        ) : (
          ledger.slice(0, 5).map((txn) => (
            <View key={txn.id} style={styles.txnRow}>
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
                  { color: txn.amount >= 0 ? colors.jade : colors.coral },
                ]}
              >
                {signedPeso(txn.amount)}
              </Text>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brand: { flexShrink: 1 },
  muted: { color: colors.muted },
  gold: { color: colors.gold },
  goldLabel: { color: colors.gold, letterSpacing: 1.4, fontSize: 11 },
  daily: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(244,201,93,0.28)',
    padding: 16,
    gap: 12,
  },
  dailyHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dailyCopy: { flex: 1, gap: 2 },
  claimButton: { minHeight: 42, paddingHorizontal: 18 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 8,
    backgroundColor: colors.ink,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: colors.goldDim, borderColor: colors.goldDim },
  dotNext: { borderColor: colors.gold },
  dotText: { color: colors.text },
  jackpot: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(244,201,93,0.2)',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  jackpotValue: {
    color: colors.gold,
    fontVariant: ['tabular-nums'],
    fontSize: 26,
  },
  promoRow: { gap: 12, paddingRight: 20 },
  promo: {
    width: 250,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: 14,
    gap: 6,
  },
  link: { color: colors.gold },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  activity: { gap: 12, paddingVertical: 12 },
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  txnCopy: { gap: 1 },
  txnAmount: { fontVariant: ['tabular-nums'] },
});
