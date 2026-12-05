import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { GameId, GameMeta } from '../games/config';
import { colors, radius } from '../theme';
import { Text } from './ui';

export const GAME_ICONS: Record<
  GameId,
  ComponentProps<typeof MaterialCommunityIcons>['name']
> = {
  wheel: 'ferris-wheel',
  slots: 'slot-machine',
  color: 'dice-multiple',
  crash: 'chart-line',
  coinflip: 'currency-php',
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
      <MaterialCommunityIcons
        name={GAME_ICONS[game.id]}
        size={26}
        color={colors.gold}
        style={styles.icon}
      />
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
        <Ionicons name="chevron-forward" size={13} color={colors.gold} />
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
  icon: { marginBottom: 4 },
  tagline: { color: colors.muted, minHeight: 30 },
  playRow: { flexDirection: 'row', gap: 4, marginTop: 4 },
  play: { color: colors.gold },
});
