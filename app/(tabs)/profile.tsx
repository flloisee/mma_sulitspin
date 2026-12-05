import { Alert, StyleSheet, Switch, View } from 'react-native';
import { Button, Card, Screen, SectionHeader, Text } from '../../src/components/ui';
import { maskMobile, peso } from '../../src/format';
import { useStore } from '../../src/store';
import { colors, radius } from '../../src/theme';
import { vipTier } from '../../src/vip';

export default function Profile() {
  const session = useStore((state) => state.session);
  const wallet = useStore((state) => state.wallet);
  const haptics = useStore((state) => state.settings.haptics);
  const setHaptics = useStore((state) => state.setHaptics);
  const resetDemo = useStore((state) => state.resetDemo);
  const tier = vipTier(wallet.lifetimeWagered);

  const confirmReset = () => {
    Alert.alert(
      'Reset data?',
      'This deletes your balance, history, and settings. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            resetDemo().catch(() => {});
          },
        },
      ],
    );
  };

  const remaining = tier.next ? tier.next.minWagered - wallet.lifetimeWagered : 0;

  return (
    <Screen>
      <Text variant="display">Profile</Text>

      <Card style={styles.identity}>
        <View style={styles.avatar}>
          <Text variant="title" style={styles.avatarText}>
            {session?.displayName.slice(-4) ?? 'P'}
          </Text>
        </View>
        <View style={styles.identityCopy}>
          <Text variant="heading">{session?.displayName ?? 'Player'}</Text>
          <Text variant="caption" style={styles.muted}>
            {session ? maskMobile(session.mobile) : '—'}
          </Text>
        </View>
      </Card>

      <Card style={styles.vip}>
        <View style={styles.vipHead}>
          <Text variant="label" style={styles.muted}>
            VIP TIER
          </Text>
          <Text variant="heading" style={styles.gold}>
            {tier.current.name}
          </Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(tier.progress * 100)}%` }]} />
        </View>
        <Text variant="caption" style={styles.muted}>
          {tier.next
            ? `${peso(remaining)} more wagered to reach ${tier.next.name}.`
            : 'Top tier reached. Impressive wagering.'}
        </Text>
      </Card>

      <SectionHeader title="Settings" />
      <Card style={styles.settings}>
        <View style={styles.settingRow}>
          <View style={styles.settingCopy}>
            <Text variant="body">Haptics</Text>
            <Text variant="caption" style={styles.muted}>
              Vibrate on presses and wins.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Haptics"
            value={haptics}
            onValueChange={setHaptics}
            trackColor={{ false: colors.elevated, true: colors.goldDim }}
            thumbColor={haptics ? colors.gold : colors.muted}
          />
        </View>
      </Card>

      <Button title="Reset data" variant="danger" onPress={confirmReset} />

      <Text variant="caption" style={[styles.muted, styles.credit]}>
        Coin photos: Itsquietuptown, Wikimedia Commons, CC BY-SA 4.0.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: colors.muted },
  gold: { color: colors.gold },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.ink, fontSize: 15 },
  identityCopy: { gap: 2 },
  vip: { gap: 10 },
  vipHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.elevated,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.gold, borderRadius: radius.pill },
  settings: { paddingVertical: 10 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  settingCopy: { flex: 1, gap: 1 },
  credit: { textAlign: 'center', paddingHorizontal: 12 },
});
