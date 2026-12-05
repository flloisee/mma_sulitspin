import { StyleSheet, View } from 'react-native';
import { multiplierText, peso, signedPeso } from '../format';
import type { Txn } from '../store';
import { colors, radius } from '../theme';
import { Text } from './ui';

export function ResultBanner({ txn }: { txn: Txn }) {
  const won = txn.payout > 0;
  const crashed = txn.game === 'crash' && !won;
  const title = won
    ? `Panalo ${multiplierText(txn.payout / txn.stake)}`
    : crashed
      ? 'Crashed'
      : 'Walang panalo';

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.wrap, { borderColor: won ? 'rgba(71,209,138,0.4)' : colors.hairline }]}
    >
      <Text variant="heading" style={{ color: won ? colors.jade : colors.muted }}>
        {title}
      </Text>
      <Text variant="caption" style={styles.detail}>
        Stake {peso(txn.stake)} · Payout {peso(txn.payout)} · Net {signedPeso(txn.amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 4,
  },
  detail: { color: colors.muted, fontVariant: ['tabular-nums'] },
});
