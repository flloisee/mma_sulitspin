import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { peso } from '../format';
import { GAME_CONFIG, type GameId } from '../games/config';
import { haptic } from '../haptics';
import { useTheme } from '../hooks';
import type { Txn } from '../store';
import { radius, space, type ThemeColors } from '../theme';
import { BalancePill } from './BalancePill';
import { BetStepper } from './BetStepper';
import { MAX_MULTIPLIER } from './GameCard';
import { LastRounds } from './LastRounds';
import { ResultBanner } from './ResultBanner';
import { Button, Card, PressableScale, Text } from './ui';

export interface GameError {
  message: string;
  deposit: boolean;
}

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
  error,
  children,
  overlay,
}: {
  game: GameId;
  title: string;
  stake: number;
  onStake: (value: number) => void;
  busy: boolean;
  actionLabel: string;
  actionVariant?: 'primary' | 'accent' | 'crimson' | 'positive' | 'ghost' | 'danger';
  onAction: () => void;
  actionDisabled?: boolean;
  actionLoading?: boolean;
  result: Txn | null;
  error?: GameError | null;
  children: ReactNode;
  overlay?: ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const meta = GAME_CONFIG[game];

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
        <View style={styles.header}>
          <PressableScale
            scaleTo={0.93}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            onPress={() => {
              haptic('selection');
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)');
            }}
            style={styles.back}
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={22}
              color={colors.text}
            />
          </PressableScale>
          <View style={styles.titleWrap}>
            <Text variant="heading" numberOfLines={1}>
              {title}
            </Text>
            <Text variant="micro" style={styles.subtitle} numberOfLines={1}>
              Min {peso(meta.min)} · {MAX_MULTIPLIER[game]}
            </Text>
          </View>
          <BalancePill compact />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          {children}

          {error ? (
            <Card style={styles.errorCard}>
              <View style={styles.errorRow}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={18}
                  color={colors.negative}
                />
                <Text variant="label" style={styles.errorText}>
                  {error.message}
                </Text>
              </View>
              {error.deposit ? (
                <Button
                  title="Cash in now"
                  variant="ghost"
                  size="sm"
                  icon="plus"
                  onPress={() => router.push('/deposit')}
                />
              ) : null}
            </Card>
          ) : null}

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

          {result ? <ResultBanner txn={result} /> : null}

          <LastRounds game={game} />

          <View style={styles.hintRow}>
            <MaterialCommunityIcons
              name="information-outline"
              size={15}
              color={colors.muted}
            />
            <Text variant="caption" style={styles.hintText}>
              {meta.hint}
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
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.hairline,
      backgroundColor: colors.ink,
    },
    back: {
      width: 38,
      height: 38,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
    },
    titleWrap: { flex: 1, gap: 1 },
    subtitle: { color: colors.muted, fontVariant: ['tabular-nums'] },
    content: {
      paddingHorizontal: space.xl,
      paddingTop: space.lg,
      paddingBottom: space.xxl,
      gap: space.lg,
    },
    betCard: { gap: space.lg },
    errorCard: {
      borderColor: colors.negativeBorder,
      backgroundColor: colors.negativeSoft,
      gap: space.md,
    },
    errorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    errorText: { flex: 1, color: colors.negative },
    hintRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      paddingHorizontal: space.xs,
    },
    hintText: { flex: 1, color: colors.muted },
  });
