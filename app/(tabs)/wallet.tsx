import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { GAME_ICONS } from '../../src/components/GameCard';
import {
  Button,
  Card,
  PressableScale,
  Screen,
  SectionHeader,
  Text,
} from '../../src/components/ui';
import { peso, signedPeso } from '../../src/format';
import { haptic } from '../../src/haptics';
import { useTheme } from '../../src/hooks';
import { txnTitle } from '../../src/labels';
import type { Txn } from '../../src/store';
import { useStore } from '../../src/store';
import {
  elevation,
  fonts,
  radius,
  space,
  type ThemeColors,
} from '../../src/theme';
import { dayLabel, localDateKey } from '../../src/time';

function txnIcon(txn: Txn) {
  if (txn.kind === 'round' && txn.game) return GAME_ICONS[txn.game];
  if (txn.kind === 'deposit') return 'arrow-down-left';
  if (txn.kind === 'withdraw') return 'arrow-up-right';
  return 'gift-outline';
}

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
    <View style={{ flex: 1, gap: 3 }}>
      <Text variant="caption" style={{ color: colors.muted }}>
        {label}
      </Text>
      <Text
        variant="heading"
        style={[
          {
            fontFamily: fonts.display,
            fontSize: 17,
            fontVariant: ['tabular-nums'],
          },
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
  const setHideBalance = useStore((state) => state.setHideBalance);
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);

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

      <View style={styles.vaultCard}>
        <LinearGradient
          colors={[colors.stageSurface, colors.stageBg, colors.stageDeep]}
          locations={[0, 0.5, 1]}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.vaultHead}>
          <Text variant="caption" style={styles.vaultKicker}>
            Available balance
          </Text>
          <PressableScale
            scaleTo={0.94}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
            onPress={() => {
              haptic('selection');
              setHideBalance(!hidden);
            }}
            style={styles.eyeBtn}
          >
            <MaterialCommunityIcons
              name={hidden ? 'eye-off-outline' : 'eye-outline'}
              size={16}
              color={colors.stageMuted}
            />
          </PressableScale>
        </View>

        <Text
          variant="hero"
          style={styles.balance}
          accessibilityLabel={hidden ? 'Balance hidden' : peso(wallet.balance)}
        >
          {hidden ? '₱••••' : peso(wallet.balance)}
        </Text>

        {wallet.roundsPlayed > 0 ? (
          <View style={styles.netRow}>
            <Text variant="micro" style={styles.vaultKicker}>
              Session net
            </Text>
            <Text
              variant="micro"
              style={[
                styles.netPillText,
                { color: net >= 0 ? '#4CC38A' : '#E5584F' },
              ]}
            >
              {signedPeso(net)}
            </Text>
          </View>
        ) : null}

        <View style={styles.actions}>
          <Button
            title="Cash in"
            variant="accent"
            icon="plus"
            onPress={() => {
              haptic('light');
              router.push('/deposit');
            }}
            style={styles.action}
          />
          <PressableScale
            scaleTo={0.97}
            accessibilityRole="button"
            accessibilityLabel="Cash out"
            onPress={() => {
              haptic('light');
              router.push('/withdraw');
            }}
            style={styles.cashOutBtn}
          >
            <MaterialCommunityIcons
              name="arrow-up-right"
              size={17}
              color={colors.stageText}
            />
            <Text variant="label" style={styles.cashOutText}>
              Cash out
            </Text>
          </PressableScale>
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Account summary" />
        <Card style={styles.statsCard}>
          <View style={styles.statsRow}>
            <Stat
              label="Deposited"
              value={peso(wallet.lifetimeDeposited)}
              colors={colors}
            />
            <View style={styles.colDivider} />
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
            <View style={styles.colDivider} />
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
            <View style={styles.colDivider} />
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
              <Text variant="micro" style={styles.groupLabel}>
                {dayLabel(group.key)}
              </Text>
              <Card style={styles.groupCard}>
                {group.txns.map((txn, index) => {
                  const positive = txn.amount >= 0;
                  return (
                    <View
                      key={txn.id}
                      style={[styles.txnRow, index > 0 && styles.txnBorder]}
                    >
                      <View
                        style={[
                          styles.txnIcon,
                          positive ? styles.txnIconPos : styles.txnIconNeutral,
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={txnIcon(txn)}
                          size={17}
                          color={positive ? colors.positive : colors.secondary}
                        />
                      </View>
                      <View style={styles.txnCopy}>
                        <Text variant="label" style={styles.txnTitle}>
                          {txnTitle(txn)}
                        </Text>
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
                            color: positive ? colors.positive : colors.negative,
                          },
                        ]}
                      >
                        {signedPeso(txn.amount)}
                      </Text>
                    </View>
                  );
                })}
              </Card>
            </View>
          ))
        )}
      </View>
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    muted: { color: colors.muted, fontVariant: ['tabular-nums'] },
    section: { gap: space.md },
    vaultCard: {
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      borderTopColor: colors.stageHighlight,
      padding: space.xl,
      gap: space.md,
      overflow: 'hidden',
      ...elevation('stage', isDark),
    },
    vaultHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    vaultKicker: { color: colors.stageMuted },
    eyeBtn: {
      width: 32,
      height: 32,
      borderRadius: radius.pill,
      backgroundColor: 'rgba(255,255,255,0.06)',
      borderWidth: 1,
      borderColor: colors.stageHairline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    balance: {
      color: colors.stageText,
      fontSize: 40,
      lineHeight: 44,
      letterSpacing: -1,
      fontVariant: ['tabular-nums'],
    },
    netRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    netPillText: {
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
    actions: { flexDirection: 'row', gap: space.md, marginTop: space.xs },
    action: { flex: 1 },
    cashOutBtn: {
      flex: 1,
      minHeight: 50,
      borderRadius: radius.md,
      backgroundColor: colors.stageSurface,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.sm,
    },
    cashOutText: {
      color: colors.stageText,
      fontFamily: fonts.uiBold,
      fontSize: 15,
    },
    statsCard: { paddingVertical: space.xs },
    statsRow: {
      flexDirection: 'row',
      gap: space.md,
      paddingVertical: space.md,
      alignItems: 'center',
    },
    colDivider: {
      width: StyleSheet.hairlineWidth,
      alignSelf: 'stretch',
      backgroundColor: colors.hairline,
    },
    statsDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.hairline,
    },
    group: { gap: space.sm },
    groupLabel: {
      color: colors.muted,
      fontFamily: fonts.ui,
      paddingHorizontal: space.xs,
    },
    groupCard: { paddingVertical: space.xs },
    txnRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: space.md,
      gap: space.md,
    },
    txnBorder: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.hairline,
    },
    txnIcon: {
      width: 34,
      height: 34,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    txnIconPos: {
      backgroundColor: colors.positiveSoft,
    },
    txnIconNeutral: {
      backgroundColor: colors.elevated,
    },
    txnCopy: { flex: 1, gap: 2 },
    txnTitle: { fontFamily: fonts.ui },
    txnAmount: {
      fontFamily: fonts.display,
      fontVariant: ['tabular-nums'],
    },
  });
