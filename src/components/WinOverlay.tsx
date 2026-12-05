import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { multiplierText, peso } from '../format';
import type { Txn } from '../store';
import { colors } from '../theme';
import { Text } from './ui';

export function WinOverlay({ txn, onClose }: { txn: Txn; onClose: () => void }) {
  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <LinearGradient
        colors={['#3B2B06', colors.ink, colors.ink]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Text variant="label" style={styles.kicker}>
        BIG WIN
      </Text>
      <Text variant="display" style={styles.amount}>
        {peso(txn.payout)}
      </Text>
      <Text variant="body" style={styles.caption}>
        {multiplierText(txn.payout / txn.stake)} ang taya mo
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Claim big win"
        onPress={onClose}
        style={({ pressed }) => [styles.claim, pressed && { transform: [{ scale: 0.97 }] }]}
      >
        <Text variant="label" style={styles.claimText}>
          Claim
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 8,
    zIndex: 20,
  },
  kicker: { color: colors.gold, letterSpacing: 4, fontSize: 13 },
  amount: { fontSize: 54, lineHeight: 62, color: colors.gold, fontVariant: ['tabular-nums'] },
  caption: { color: colors.muted, marginBottom: 18 },
  claim: {
    backgroundColor: colors.gold,
    paddingHorizontal: 36,
    paddingVertical: 14,
    borderRadius: 999,
  },
  claimText: { color: colors.ink, fontFamily: 'Inter_600SemiBold' },
});
