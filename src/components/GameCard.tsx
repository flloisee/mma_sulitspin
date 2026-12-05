import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import type { GameId, GameMeta } from '../games/config';
import { colors, radius } from '../theme';
import { Text } from './ui';

export const GAME_ICONS: Record<GameId, string> = {
  wheel: '🎡',
  slots: '🎰',
  color: '🎲',
  crash: '📈',
  coinflip: '🪙',
};

export function GameCard({ game, wide = false }: { game: GameMeta; wide?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Play ${game.name}`}
      onPress={() => router.push(`/game/${game.id}`)}
      style={({ pressed }) => [
        styles.card,
        wide ? styles.wide : styles.half,
        pressed && { transform: [{ scale: 0.97 }] },
      ]}
    >
      <Text style={styles.icon}>{GAME_ICONS[game.id]}</Text>
      <Text variant="heading" numberOfLines={1}>
        {game.name}
      </Text>
      <Text variant="caption" style={styles.tagline} numberOfLines={2}>
        {game.tagline}
      </Text>
      <View style={styles.playRow}>
        <Text variant="label" style={styles.play}>
          Play
        </Text>
        <Text variant="label" style={styles.play}>
          ›
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: 14,
    gap: 4,
  },
  half: { width: '48%' },
  wide: { width: '100%' },
  icon: { fontSize: 26, marginBottom: 4 },
  tagline: { color: colors.muted, minHeight: 30 },
  playRow: { flexDirection: 'row', gap: 4, marginTop: 4 },
  play: { color: colors.gold },
});
