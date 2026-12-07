import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BalancePill } from '../../src/components/BalancePill';
import { GameCard } from '../../src/components/GameCard';
import { Chip, Screen, Text } from '../../src/components/ui';
import { GAME_CONFIG, type GameId } from '../../src/games/config';
import { haptic } from '../../src/haptics';
import { useTheme } from '../../src/hooks';
import { space, type ThemeColors } from '../../src/theme';

type Filter = 'all' | 'fast' | 'high';

const FILTERS: { id: Filter; label: string; games: GameId[] }[] = [
  { id: 'all', label: 'All tables', games: ['wheel', 'slots', 'color', 'crash', 'coinflip'] },
  { id: 'fast', label: 'Instant', games: ['coinflip', 'color', 'crash'] },
  { id: 'high', label: 'High payout', games: ['slots', 'wheel', 'crash'] },
];

export default function Games() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [filter, setFilter] = useState<Filter>('all');

  const active = FILTERS.find((item) => item.id === filter) ?? FILTERS[0]!;

  return (
    <Screen>
      <View style={styles.top}>
        <View style={styles.head}>
          <Text variant="display">Tables</Text>
          <Text variant="caption" style={styles.muted}>
            {active.games.length} peso tables · Instant local payout
          </Text>
        </View>
        <BalancePill compact />
      </View>

      <View style={styles.filters}>
        {FILTERS.map((item) => (
          <Chip
            key={item.id}
            label={item.label}
            active={filter === item.id}
            onPress={() => {
              haptic('selection');
              setFilter(item.id);
            }}
          />
        ))}
      </View>

      <View style={styles.stack}>
        {active.games.map((id) => (
          <GameCard
            key={id}
            game={GAME_CONFIG[id]}
            featured={filter === 'all' && id === 'wheel'}
            detailed
          />
        ))}
      </View>
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.md,
    },
    head: { gap: 2, flex: 1 },
    muted: { color: colors.muted },
    filters: {
      flexDirection: 'row',
      gap: space.sm,
    },
    stack: { gap: space.md },
  });
