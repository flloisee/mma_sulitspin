import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  Screen,
  SectionHeader,
  Text,
} from '../../src/components/ui';
import { peso, signedPeso } from '../../src/format';
import { useTheme } from '../../src/hooks';
import { txnTitle } from '../../src/labels';
import type { Txn } from '../../src/store';
import { useStore } from '../../src/store';
import { fonts, space, type ThemeColors } from '../../src/theme';
import { dayLabel, localDateKey } from '../../src/time';

function Stat({
  label,
  value,
  tone,
  colors,
}: {
  label: string;
  value: string;
  tone?: string;
  colors: ThemeColors;
}) {
  return (
    <View style={{ flex: 1, gap: space.xs }}>
      <Text variant="caption" style={{ color: colors.muted }}>
        {label}
      </Text>
      <Text
        variant="heading"
        style={[
          { fontFamily: fonts.display, fontVariant: ['tabular-nums'] },
          tone ? { color: tone } : null,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

export default function WalletScreen() {
  const wallet = useStore((state) => state.wallet);
  const ledger = useStore((state) => state.ledger);
  const hidden = useStore((state) => state.settings.hideBalance);
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const groups: { key: string; txns: Txn[] }[] = [];
  for (const txn of ledger) {
    const key = localDateKey(txn.at);
    const group = groups.find((item) => item.key === key);
    if (group) group.txns.push(txn);
    else groups.push({ key, txns: [txn] });
  }

  const net = wallet.lifetimeWon - wallet.lifetimeWagered;

  return (
    <Screen>
      <Text variant="display">Wallet</Text>

      <Card style={styles.balanceCard}>
        <Text variant="caption" style={styles.muted}>
          Available balance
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
            title="Cash in"
            onPress={() => router.push('/deposit')}
            style={styles.action}
          />
          <Button
            title="Cash out"
            variant="ghost"
            onPress={() => router.push('/withdraw')}
            style={styles.action}
          />
        </View>
      </Card>

      <View style={styles.section}>
        <SectionHeader title="Account summary" />
        <Card style={styles.statsCard}>
          <View style={styles.statsRow}>
            <Stat
              label="Deposited"
              value={peso(wallet.lifetimeDeposited)}
              colors={colors}
            />
            <Stat
              label="Wagered"
              value={peso(wallet.lifetimeWagered)}
              colors={colors}
            />
          </View>
          <View style={[styles.statsRow, styles.statsDivider]}>
            <Stat
              label="Total won"
              value={peso(wallet.lifetimeWon)}
              colors={colors}
            />
            <Stat
              label="Biggest win"
              value={peso(wallet.biggestWin)}
              tone={wallet.biggestWin > 0 ? colors.accentText : undefined}
              colors={colors}
            />
          </View>
          <View style={[styles.statsRow, styles.statsDivider]}>
            <Stat
              label="Rounds"
              value={String(wallet.roundsPlayed)}
              colors={colors}
            />
            <Stat
              label="Net"
              value={signedPeso(net)}
              tone={net >= 0 ? colors.positive : colors.negative}
              colors={colors}
            />
          </View>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Transactions" />
        {groups.length === 0 ? (
          <Card>
            <Text variant="caption" style={styles.muted}>
              No transactions yet · Cash in or play a round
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
                      <Text variant="label">{txnTitle(txn)}</Text>
                      <Text variant="caption" style={styles.muted}>
                        {new Date(txn.at).toLocaleTimeString('en-PH', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                        {' · Bal '}
                        {peso(txn.balanceAfter)}
                      </Text>
                    </View>
                    <Text
                      variant="label"
                      style={[
                        styles.txnAmount,
                        {
                          color:
                            txn.amount >= 0 ? colors.positive : colors.negative,
                        },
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
      </View>
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    muted: { color: colors.muted },
    section: { gap: space.md },
    balanceCard: {
      padding: space.xl,
      gap: space.md,
    },
    balance: {
      color: colors.text,
      fontFamily: fonts.display,
      fontVariant: ['tabular-nums'],
      fontSize: 36,
      lineHeight: 42,
      letterSpacing: -0.6,
    },
    actions: { flexDirection: 'row', gap: space.md, marginTop: space.xs },
    action: { flex: 1 },
    statsCard: { paddingVertical: space.xs },
    statsRow: {
      flexDirection: 'row',
      gap: space.md,
      paddingVertical: space.md,
    },
    statsDivider: {
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
    },
    group: { gap: space.sm },
    groupLabel: { color: colors.muted },
    groupCard: { paddingVertical: space.xs },
    txnRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: space.md,
      gap: space.md,
    },
    txnBorder: {
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
    },
    txnCopy: { flex: 1, gap: space.xs },
    txnAmount: {
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
  });
