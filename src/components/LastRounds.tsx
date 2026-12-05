import { StyleSheet, View } from 'react-native';
import { multiplierText, signedPeso } from '../format';
import type { GameId } from '../games/config';
import { useStore } from '../store';
import { colors, radius } from '../theme';
import { Text } from './ui';

export function LastRounds({ game }: { game: GameId }) {
  const ledger = useStore((state) => state.ledger);
  const rounds = ledger
    .filter((txn) => txn.kind === 'round' && txn.game === game)
    .slice(0, 5);

  return (
    <View style={styles.wrap}>
      <Text variant="caption" style={styles.title}>
        Last 5 rounds
      </Text>
      <View style={styles.row}>
        {rounds.length === 0 ? (
          <Text variant="caption" style={styles.empty}>
            Wala pang rounds. Tara, laro na.
          </Text>
        ) : (
          rounds.map((txn) => (
            <View
              key={txn.id}
              style={[styles.pill, txn.payout > 0 ? styles.win : styles.loss]}
              accessibilityLabel={
                txn.payout > 0
                  ? `Won ${multiplierText(txn.payout / txn.stake)}`
                  : 'Lost round'
              }
            >
              <Text
                variant="label"
                style={{ color: txn.payout > 0 ? colors.jade : colors.muted }}
              >
                {txn.payout > 0 ? multiplierText(txn.payout / txn.stake) : 'L'}
              </Text>
              <Text variant="caption" style={styles.net}>
                {signedPeso(txn.amount)}
              </Text>
            </View>
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  title: { color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  empty: { color: colors.muted },
  pill: {
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  win: { borderColor: 'rgba(71,209,138,0.35)', backgroundColor: 'rgba(71,209,138,0.08)' },
  loss: { borderColor: colors.hairline, backgroundColor: colors.surface },
  net: { color: colors.muted, fontVariant: ['tabular-nums'] },
});
