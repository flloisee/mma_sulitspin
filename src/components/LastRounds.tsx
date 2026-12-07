import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { multiplierText, signedPeso } from '../format';
import type { GameId } from '../games/config';
import { useTheme } from '../hooks';
import { useStore } from '../store';
import { fonts, radius, space, type ThemeColors } from '../theme';
import { Text } from './ui';

export function LastRounds({ game }: { game: GameId }) {
  const ledger = useStore((state) => state.ledger);
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const rounds = ledger
    .filter((txn) => txn.kind === 'round' && txn.game === game)
    .slice(0, 8);

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text variant="caption" style={styles.title}>
          Recent rounds
        </Text>
        {rounds.length > 0 ? (
          <Text variant="micro" style={styles.count}>
            Last {rounds.length}
          </Text>
        ) : null}
      </View>

      {rounds.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text variant="caption" style={styles.empty}>
            No rounds yet · Results appear here
          </Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {rounds.map((txn, index) => {
            const win = txn.payout > 0;
            const latest = index === 0;
            return (
              <View
                key={txn.id}
                style={[
                  styles.pill,
                  win ? styles.win : styles.loss,
                  latest && styles.latest,
                ]}
                accessibilityLabel={
                  win
                    ? `Won ${multiplierText(txn.payout / txn.stake)}`
                    : 'Lost round'
                }
              >
                <View style={styles.pillTop}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: win ? colors.positive : colors.muted },
                    ]}
                  />
                  <Text
                    variant="label"
                    style={[
                      styles.mult,
                      { color: win ? colors.positive : colors.secondary },
                    ]}
                  >
                    {win ? multiplierText(txn.payout / txn.stake) : '0x'}
                  </Text>
                </View>
                <Text variant="micro" style={styles.net}>
                  {signedPeso(txn.amount)}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: { gap: space.sm },
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: { color: colors.muted, fontFamily: fonts.ui },
    count: { color: colors.muted, fontVariant: ['tabular-nums'] },
    row: { flexDirection: 'row', gap: space.sm },
    emptyBox: {
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.hairline,
      backgroundColor: colors.surface,
      paddingHorizontal: space.md,
      paddingVertical: space.md,
    },
    empty: { color: colors.muted },
    pill: {
      borderRadius: radius.md,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      alignItems: 'center',
      borderWidth: 1,
      minWidth: 74,
      gap: 2,
    },
    latest: {
      borderWidth: 1.5,
    },
    pillTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: radius.pill,
    },
    win: {
      borderColor: colors.positiveBorder,
      backgroundColor: colors.positiveSoft,
    },
    loss: {
      borderColor: colors.hairline,
      backgroundColor: colors.surface,
    },
    mult: { fontFamily: fonts.uiBold, fontVariant: ['tabular-nums'] },
    net: { color: colors.secondary, fontVariant: ['tabular-nums'] },
  });
