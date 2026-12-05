import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Screen, SectionHeader, Text } from '../../src/components/ui';
import { peso, signedPeso } from '../../src/format';
import { txnTitle } from '../../src/labels';
import { useStore } from '../../src/store';
import { colors, radius } from '../../src/theme';
import { dayLabel, localDateKey } from '../../src/time';
import type { Txn } from '../../src/store';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text variant="caption" style={styles.muted}>
        {label}
      </Text>
      <Text variant="heading" style={styles.statValue}>
        {value}
      </Text>
    </View>
  );
}

export default function WalletScreen() {
  const wallet = useStore((state) => state.wallet);
  const ledger = useStore((state) => state.ledger);
  const hidden = useStore((state) => state.settings.hideBalance);

  const groups: { key: string; txns: Txn[] }[] = [];
  for (const txn of ledger) {
    const key = localDateKey(txn.at);
    const group = groups.find((item) => item.key === key);
    if (group) group.txns.push(txn);
    else groups.push({ key, txns: [txn] });
  }

  return (
    <Screen>
      <View style={styles.head}>
        <Text variant="display">Wallet</Text>
        <View style={styles.demoPill}>
          <Text variant="caption" style={styles.gold}>
            DEMO MONEY
          </Text>
        </View>
      </View>

      <Card style={styles.balanceCard}>
        <Text variant="label" style={styles.muted}>
          Available demo balance
        </Text>
        <Text
          variant="display"
          style={styles.balance}
          accessibilityLabel={hidden ? 'Balance hidden' : peso(wallet.balance)}
        >
          {hidden ? '₱••••' : peso(wallet.balance)}
        </Text>
        <View style={styles.actions}>
          <Button
            title="Deposit"
            onPress={() => router.push('/deposit')}
            style={styles.action}
          />
          <Button
            title="Withdraw"
            variant="ghost"
            onPress={() => router.push('/withdraw')}
            style={styles.action}
          />
        </View>
        <Text variant="caption" style={styles.muted}>
          Walang totoong pera. Lahat ng deposit at withdrawal ay pekeng demo.
        </Text>
      </Card>

      <SectionHeader title="Demo stats" />
      <Card style={styles.statsCard}>
        <View style={styles.statsRow}>
          <Stat label="Deposited" value={peso(wallet.lifetimeDeposited)} />
          <Stat label="Wagered" value={peso(wallet.lifetimeWagered)} />
        </View>
        <View style={styles.statsRow}>
          <Stat label="Won" value={peso(wallet.lifetimeWon)} />
          <Stat label="Biggest win" value={peso(wallet.biggestWin)} />
        </View>
        <View style={styles.statsRow}>
          <Stat label="Rounds played" value={String(wallet.roundsPlayed)} />
          <Stat
            label="Net profit"
            value={signedPeso(wallet.lifetimeWon - wallet.lifetimeWagered)}
          />
        </View>
      </Card>

      <SectionHeader title="History" />
      {groups.length === 0 ? (
        <Card>
          <Text variant="caption" style={styles.muted}>
            Wala pang transactions. Mag-deposit o maglaro para may record.
          </Text>
        </Card>
      ) : (
        groups.map((group) => (
          <View key={group.key} style={styles.group}>
            <Text variant="caption" style={styles.groupLabel}>
              {dayLabel(group.key)}
            </Text>
            <Card style={styles.groupCard}>
              {group.txns.map((txn, index) => (
                <View
                  key={txn.id}
                  style={[styles.txnRow, index > 0 && styles.txnBorder]}
                >
                  <View style={styles.txnCopy}>
                    <Text variant="body">{txnTitle(txn)}</Text>
                    <Text variant="caption" style={styles.muted}>
                      {new Date(txn.at).toLocaleTimeString('en-PH', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                      {'  ·  bal '}
                      {peso(txn.balanceAfter)}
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
              ))}
            </Card>
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gold: { color: colors.gold, letterSpacing: 1.2 },
  muted: { color: colors.muted },
  demoPill: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(244,201,93,0.4)',
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  balanceCard: { gap: 10 },
  balance: { fontVariant: ['tabular-nums'], fontSize: 34, lineHeight: 40 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  action: { flex: 1 },
  statsCard: { gap: 16 },
  statsRow: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, gap: 2 },
  statValue: { fontVariant: ['tabular-nums'] },
  group: { gap: 8 },
  groupLabel: { color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
  groupCard: { paddingVertical: 4 },
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: 12,
  },
  txnBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  txnCopy: { flex: 1, gap: 1 },
  txnAmount: { fontVariant: ['tabular-nums'] },
});
