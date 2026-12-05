import { StyleSheet, View } from 'react-native';
import { GameCard } from '../../src/components/GameCard';
import { Card, Screen, Text } from '../../src/components/ui';
import { GAME_CONFIG } from '../../src/games/config';
import { colors } from '../../src/theme';

export default function Games() {
  return (
    <Screen>
      <View style={styles.head}>
        <Text variant="display">Games</Text>
        <Text variant="caption" style={styles.muted}>
          Lima ang laro. Lahat fake money.
        </Text>
      </View>
      <View style={styles.grid}>
        {Object.values(GAME_CONFIG).map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </View>
      <Card>
        <Text variant="caption" style={styles.muted}>
          Payout hints nasa loob ng bawat laro. Ang balanse ay demo lang at hindi
          totoong pera.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 2 },
  muted: { color: colors.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
