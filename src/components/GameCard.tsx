import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { peso } from '../format';
import type { GameId, GameMeta } from '../games/config';
import { haptic } from '../haptics';
import { useTheme } from '../hooks';
import { fonts, radius, space, type ThemeColors } from '../theme';
import { PressableScale, Text } from './ui';

export const GAME_ICONS: Record<
  GameId,
  ComponentProps<typeof MaterialCommunityIcons>['name']
> = {
  wheel: 'ferris-wheel',
  slots: 'slot-machine-outline',
  color: 'dice-multiple-outline',
  crash: 'chart-line-variant',
  coinflip: 'circle-multiple-outline',
};

const MAX_MULTIPLIER: Record<GameId, string> = {
  wheel: 'Up to 50x',
  slots: 'Up to 250x',
  color: 'Up to 4x',
  crash: 'Up to 50x',
  coinflip: '2x',
};

const WHEEL_SPOKES = Array.from({ length: 8 }, (_, index) => {
  const rad = (index * 45 * Math.PI) / 180;
  return {
    x1: 32 + Math.cos(rad) * 8,
    y1: 32 + Math.sin(rad) * 8,
    x2: 32 + Math.cos(rad) * 26,
    y2: 32 + Math.sin(rad) * 26,
  };
});

function MiniWheelGraphic({
  accent,
  hairline,
}: {
  accent: string;
  hairline: string;
}) {
  return (
    <Svg width={64} height={64} viewBox="0 0 64 64" fill="none">
      <Circle cx={32} cy={32} r={28} stroke={accent} strokeWidth={1.5} />
      <Circle cx={32} cy={32} r={24} stroke={hairline} strokeWidth={1} />
      {WHEEL_SPOKES.map((spoke, index) => (
        <Line
          key={index}
          x1={spoke.x1}
          y1={spoke.y1}
          x2={spoke.x2}
          y2={spoke.y2}
          stroke={hairline}
          strokeWidth={1}
        />
      ))}
      <Path d="M 32 32 L 26 7 A 26 26 0 0 1 38 7 Z" fill={accent} opacity={0.28} />
      <Path d="M 32 2 L 35 8 L 29 8 Z" fill={accent} />
      <Circle cx={32} cy={32} r={7} fill={accent} />
    </Svg>
  );
}

export function GameCard({
  game,
  featured = false,
}: {
  game: GameMeta;
  featured?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const cap = MAX_MULTIPLIER[game.id];

  if (featured) {
    return (
      <PressableScale
        scaleTo={0.98}
        accessibilityRole="button"
        accessibilityLabel={`Play ${game.name}`}
        onPress={() => {
          haptic('light');
          router.push(`/game/${game.id}`);
        }}
        style={styles.featured}
      >
        <View style={styles.featuredRow}>
          <View style={styles.featuredCopy}>
            <Text variant="caption" style={styles.featuredKicker}>
              Featured table
            </Text>
            <Text variant="title" style={styles.featuredTitle}>
              {game.name}
            </Text>
            <Text variant="caption" style={styles.featuredSub}>
              {game.tagline}
            </Text>
          </View>
          <View style={styles.featuredVisual}>
            <MiniWheelGraphic
              accent={colors.accentBright}
              hairline="rgba(244,238,228,0.22)"
            />
          </View>
        </View>
        <View style={styles.featuredMeta}>
          <Text variant="caption" style={styles.featuredMin}>
            Min {peso(game.min)}
          </Text>
          <Text variant="label" style={styles.featuredCap}>
            {cap}
          </Text>
        </View>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={`Play ${game.name}`}
      onPress={() => {
        haptic('light');
        router.push(`/game/${game.id}`);
      }}
      style={styles.card}
    >
      <View style={styles.topRow}>
        <View style={styles.iconBox}>
          <MaterialCommunityIcons
            name={GAME_ICONS[game.id]}
            size={18}
            color={colors.secondary}
          />
        </View>
        <Text variant="caption" style={styles.capText}>
          {cap}
        </Text>
      </View>

      <View style={styles.copy}>
        <Text variant="heading" numberOfLines={1}>
          {game.name}
        </Text>
        <Text variant="caption" style={styles.tagline} numberOfLines={1}>
          {game.tagline}
        </Text>
      </View>

      <View style={styles.footer}>
        <Text variant="caption" style={styles.minMuted}>
          Min {peso(game.min)}
        </Text>
        <MaterialCommunityIcons
          name="chevron-right"
          size={16}
          color={colors.muted}
        />
      </View>
    </PressableScale>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    featured: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
      padding: space.lg,
      gap: space.md,
    },
    featuredRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.md,
    },
    featuredCopy: {
      flex: 1,
      gap: space.xs,
    },
    featuredKicker: {
      color: colors.accentText,
      fontFamily: fonts.ui,
    },
    featuredTitle: {
      color: colors.text,
    },
    featuredSub: {
      color: colors.secondary,
    },
    featuredVisual: {
      width: 68,
      height: 68,
      borderRadius: radius.md,
      backgroundColor: colors.stageBg,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    featuredMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: space.md,
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
    },
    featuredMin: {
      color: colors.muted,
      fontVariant: ['tabular-nums'],
    },
    featuredCap: {
      color: colors.accentText,
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
    card: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.hairline,
      padding: space.lg,
      gap: space.md,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
    },
    iconBox: {
      width: 32,
      height: 32,
      borderRadius: radius.sm,
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.hairline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    capText: {
      color: colors.accentText,
      fontFamily: fonts.ui,
      fontVariant: ['tabular-nums'],
    },
    copy: {
      gap: space.xs,
    },
    tagline: {
      color: colors.muted,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: space.sm,
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
    },
    minMuted: {
      color: colors.muted,
      fontVariant: ['tabular-nums'],
    },
  });
