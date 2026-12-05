import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GAME_CONFIG, type GameId } from '../games/config';
import type { Txn } from '../store';
import { colors } from '../theme';
import { BalancePill } from './BalancePill';
import { BetStepper } from './BetStepper';
import { LastRounds } from './LastRounds';
import { ResultBanner } from './ResultBanner';
import { Button, Card, Text } from './ui';

export function GameShell({
  game,
  title,
  stake,
  onStake,
  busy,
  actionLabel,
  onAction,
  actionDisabled = false,
  actionLoading,
  result,
  children,
  overlay,
}: {
  game: GameId;
  title: string;
  stake: number;
  onStake: (value: number) => void;
  busy: boolean;
  actionLabel: string;
  onAction: () => void;
  actionDisabled?: boolean;
  actionLoading?: boolean;
  result: Txn | null;
  children: ReactNode;
  overlay?: ReactNode;
}) {
  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.root}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
            style={({ pressed }) => [styles.back, pressed && { transform: [{ scale: 0.9 }] }]}
          >
            <Text variant="title" style={styles.backText}>
              ‹
            </Text>
          </Pressable>
          <View style={styles.titleWrap}>
            <Text variant="title" numberOfLines={1}>
              {title}
            </Text>
            <Text variant="caption" style={styles.subtitle}>
              Demo play · fake money
            </Text>
          </View>
          <BalancePill compact />
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {children}
          {result ? <ResultBanner txn={result} /> : null}
          <Card style={styles.hint}>
            <Text variant="caption" style={styles.hintText}>
              {GAME_CONFIG[game].hint}
            </Text>
          </Card>
          <LastRounds game={game} />
          <BetStepper game={game} value={stake} onChange={onStake} disabled={busy} />
          <Button
            title={actionLabel}
            onPress={onAction}
            disabled={actionDisabled}
            loading={actionLoading ?? busy}
          />
        </ScrollView>
      </SafeAreaView>
      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ink },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 12,
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  backText: { marginTop: -2 },
  titleWrap: { flex: 1 },
  subtitle: { color: colors.muted },
  content: { padding: 20, paddingTop: 4, paddingBottom: 40, gap: 16 },
  hint: { padding: 12, backgroundColor: colors.surface },
  hintText: { color: colors.muted },
});
