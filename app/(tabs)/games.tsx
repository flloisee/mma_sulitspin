import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { BalancePill } from '../../src/components/BalancePill';
import { GameCard } from '../../src/components/GameCard';
import { Screen, Text } from '../../src/components/ui';
import { GAME_CONFIG } from '../../src/games/config';
import { useTheme } from '../../src/hooks';
import { space, type ThemeColors } from '../../src/theme';

export default function Games() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <Screen>
      <View style={styles.top}>
        <View style={styles.head}>
          <Text variant="display">Games</Text>
          <Text variant="caption" style={styles.muted}>
            5 peso tables
          </Text>
        </View>
        <BalancePill compact />
      </View>

      <View style={styles.stack}>
        <GameCard game={GAME_CONFIG.wheel} featured />
        <View style={styles.row}>
          <GameCard game={GAME_CONFIG.slots} />
          <GameCard game={GAME_CONFIG.color} />
        </View>
        <View style={styles.row}>
          <GameCard game={GAME_CONFIG.crash} />
          <GameCard game={GAME_CONFIG.coinflip} />
        </View>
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
    head: { gap: space.xs },
    muted: { color: colors.muted },
    stack: { gap: space.md },
    row: { flexDirection: 'row', gap: space.md },
  });
