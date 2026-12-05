import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';
import { peso } from '../format';
import { useStore } from '../store';
import { colors, radius } from '../theme';
import { Text } from './ui';

export function BalancePill({ compact = false }: { compact?: boolean }) {
  const balance = useStore((state) => state.wallet.balance);
  const hidden = useStore((state) => state.settings.hideBalance);
  const setHideBalance = useStore((state) => state.setHideBalance);

  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      <View style={styles.labels}>
        <Text variant="caption" style={styles.caption}>
          Balance
        </Text>
        <Text
          variant="heading"
          style={styles.value}
          numberOfLines={1}
          accessibilityLabel={`Balance ${hidden ? 'hidden' : peso(balance)}`}
        >
          {hidden ? '₱••••' : peso(balance)}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
        hitSlop={10}
        onPress={() => setHideBalance(!hidden)}
        style={({ pressed }) => [styles.eye, pressed && { transform: [{ scale: 0.9 }] }]}
      >
        <Ionicons name={hidden ? 'eye-off' : 'eye'} size={18} color={colors.muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.elevated,
    borderRadius: radius.pill,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  compact: { paddingVertical: 6, paddingHorizontal: 12 },
  labels: { alignItems: 'flex-end' },
  caption: { color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  value: { fontVariant: ['tabular-nums'] },
  eye: { padding: 2 },
});
