import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { multiplierText, signedPeso } from '../format';
import type { GameId } from '../games/config';
import { useTheme } from '../hooks';
import { useStore } from '../store';
import { radius, space, type ThemeColors } from '../theme';
import { Text } from './ui';

export function LastRounds({ game }: { game: GameId }) {
  const ledger = useStore((state) => state.ledger);
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const rounds = ledger
    .filter((txn) => txn.kind === 'round' && txn.game === game)
    .slice(0, 5);

  return (
    <View style={styles.wrap}>
      <Text variant="caption" style={styles.title}>
        Recent rounds
      </Text>
      <View style={styles.row}>
        {rounds.length === 0 ? (
          <Text variant="caption" style={styles.empty}>
            No rounds yet
          </Text>
        ) : (
          rounds.map((txn) => {
            const win = txn.payout > 0;
            return (
              <View
                key={txn.id}
                style={[styles.pill, win ? styles.win : styles.loss]}
                accessibilityLabel={
                  win
                    ? `Won ${multiplierText(txn.payout / txn.stake)}`
                    : 'Lost round'
                }
              >
                <Text
                  variant="label"
                  style={[
                    styles.mult,
                    { color: win ? colors.positive : colors.muted },
                  ]}
                >
                  {win ? multiplierText(txn.payout / txn.stake) : '0x'}
                </Text>
                <Text variant="caption" style={styles.net}>
                  {signedPeso(txn.amount)}
                </Text>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: { gap: space.sm },
    title: { color: colors.muted },
    row: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
    empty: { color: colors.muted },
    pill: {
      borderRadius: radius.sm,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      alignItems: 'center',
      borderWidth: 1,
      minWidth: 64,
      gap: space.xs,
    },
    win: {
      borderColor: colors.positiveBorder,
      backgroundColor: colors.positiveSoft,
    },
    loss: {
      borderColor: colors.hairline,
      backgroundColor: colors.surface,
    },
    mult: { fontVariant: ['tabular-nums'] },
    net: { color: colors.secondary, fontVariant: ['tabular-nums'] },
  });
