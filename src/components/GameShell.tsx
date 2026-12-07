import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GAME_CONFIG, type GameId } from '../games/config';
import { useTheme } from '../hooks';
import type { Txn } from '../store';
import { radius, space, type ThemeColors } from '../theme';
import { BalancePill } from './BalancePill';
import { BetStepper } from './BetStepper';
import { LastRounds } from './LastRounds';
import { ResultBanner } from './ResultBanner';
import { Button, Card, PressableScale, Text } from './ui';

export function GameShell({
  game,
  title,
  stake,
  onStake,
  busy,
  actionLabel,
  actionVariant = 'accent',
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
  actionVariant?: 'primary' | 'accent' | 'crimson' | 'ghost' | 'danger';
  onAction: () => void;
  actionDisabled?: boolean;
  actionLoading?: boolean;
  result: Txn | null;
  children: ReactNode;
  overlay?: ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.root}>
        <View style={styles.header}>
          <PressableScale
            scaleTo={0.94}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/(tabs)')
            }
            style={styles.back}
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={20}
              color={colors.text}
            />
          </PressableScale>
          <View style={styles.titleWrap}>
            <Text variant="heading" numberOfLines={1}>
              {title}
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
          <Card style={styles.betCard}>
            <BetStepper
              game={game}
              value={stake}
              onChange={onStake}
              disabled={busy}
            />
            <Button
              title={actionLabel}
              variant={actionVariant}
              onPress={onAction}
              disabled={actionDisabled}
              loading={actionLoading ?? busy}
            />
          </Card>
          <LastRounds game={game} />
          <View style={styles.hintRow}>
            <MaterialCommunityIcons
              name="information-outline"
              size={16}
              color={colors.muted}
            />
            <Text variant="caption" style={styles.hintText}>
              {GAME_CONFIG[game].hint}
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
      {overlay}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.ink },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingHorizontal: space.xl,
      paddingVertical: space.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.hairline,
      backgroundColor: colors.ink,
    },
    back: {
      width: 36,
      height: 36,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
    },
    titleWrap: { flex: 1 },
    content: {
      paddingHorizontal: space.xl,
      paddingTop: space.lg,
      paddingBottom: space.section,
      gap: space.lg,
    },
    betCard: { gap: space.lg },
    hintRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      paddingHorizontal: space.xs,
    },
    hintText: { flex: 1, color: colors.muted },
  });
