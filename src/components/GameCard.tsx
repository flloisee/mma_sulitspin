import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { peso } from '../format';
import type { GameId, GameMeta } from '../games/config';
import { haptic } from '../haptics';
import { useTheme } from '../hooks';
import { elevation, fonts, radius, space, type ThemeColors } from '../theme';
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

export const MAX_MULTIPLIER: Record<GameId, string> = {
  wheel: 'Up to 50x',
  slots: 'Up to 250x',
  color: 'Up to 4x',
  crash: 'Up to 50x',
  coinflip: '2x instant',
};

const GAME_BADGE_TONE: Record<GameId, { bg: string; fg: string; ring: string }> = {
  wheel: { bg: '#262015', fg: '#F4C95D', ring: 'rgba(244,201,93,0.34)' },
  slots: { bg: '#2C1718', fg: '#F17A74', ring: 'rgba(241,122,116,0.32)' },
  color: { bg: '#133526', fg: '#5AD69D', ring: 'rgba(90,214,157,0.32)' },
  crash: { bg: '#152534', fg: '#68B6F0', ring: 'rgba(104,182,240,0.32)' },
  coinflip: { bg: '#2A2213', fg: '#F4C95D', ring: 'rgba(244,201,93,0.34)' },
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
    <Svg width={66} height={66} viewBox="0 0 64 64" fill="none">
      <Circle cx={32} cy={32} r={28} stroke={accent} strokeWidth={1.6} />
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
      <Path d="M 32 32 L 26 7 A 26 26 0 0 1 38 7 Z" fill={accent} opacity={0.34} />
      <Path d="M 32 2 L 35.2 8.2 L 28.8 8.2 Z" fill={accent} />
      <Circle cx={32} cy={32} r={6.5} fill={accent} />
    </Svg>
  );
}

export function GameCard({
  game,
  featured = false,
  detailed = false,
}: {
  game: GameMeta;
  featured?: boolean;
  detailed?: boolean;
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const cap = MAX_MULTIPLIER[game.id];
  const badge = GAME_BADGE_TONE[game.id];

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
        <LinearGradient
          colors={[colors.stageSurface, colors.stageBg, colors.stageDeep]}
          locations={[0, 0.45, 1]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.featuredRow}>
          <View style={styles.featuredCopy}>
            <View style={styles.featuredBadge}>
              <View style={styles.featuredDot} />
              <Text variant="micro" style={styles.featuredKicker}>
                Featured table
              </Text>
            </View>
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
          <View style={styles.featuredStats}>
            <Text variant="caption" style={styles.featuredMin}>
              Min {peso(game.min)}
            </Text>
            <Text variant="caption" style={styles.featuredSep}>
              ·
            </Text>
            <Text variant="label" style={styles.featuredCap}>
              {cap}
            </Text>
          </View>
          <View style={styles.playPill}>
            <Text variant="micro" style={styles.playPillText}>
              Play
            </Text>
            <MaterialCommunityIcons
              name="arrow-right"
              size={13}
              color={colors.onAccent}
            />
          </View>
        </View>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      scaleTo={0.975}
      accessibilityRole="button"
      accessibilityLabel={`Play ${game.name}`}
      onPress={() => {
        haptic('light');
        router.push(`/game/${game.id}`);
      }}
      style={styles.card}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.iconBox,
            { backgroundColor: badge.bg, borderColor: badge.ring },
          ]}
        >
          <MaterialCommunityIcons
            name={GAME_ICONS[game.id]}
            size={19}
            color={badge.fg}
          />
        </View>
        <View style={styles.capPill}>
          <Text variant="micro" style={styles.capText}>
            {cap}
          </Text>
        </View>
      </View>

      <View style={styles.copy}>
        <Text variant="heading" numberOfLines={1}>
          {game.name}
        </Text>
        <Text
          variant="caption"
          style={styles.tagline}
          numberOfLines={detailed ? 2 : 1}
        >
          {detailed ? game.hint : game.tagline}
        </Text>
      </View>

      <View style={styles.footer}>
        <Text variant="caption" style={styles.minMuted}>
          {detailed
            ? `${peso(game.min)} – ${peso(game.max)}`
            : `Min ${peso(game.min)}`}
        </Text>
        <MaterialCommunityIcons
          name="chevron-right"
          size={17}
          color={colors.muted}
        />
      </View>
    </PressableScale>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    featured: {
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      borderTopColor: colors.stageHighlight,
      padding: space.xl,
      gap: space.md,
      overflow: 'hidden',
      ...elevation('stage', isDark),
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
    featuredBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 2,
    },
    featuredDot: {
      width: 6,
      height: 6,
      borderRadius: radius.pill,
      backgroundColor: colors.accentBright,
    },
    featuredKicker: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
    },
    featuredTitle: {
      color: colors.stageText,
    },
    featuredSub: {
      color: colors.stageMuted,
    },
    featuredVisual: {
      width: 74,
      height: 74,
      borderRadius: radius.pill,
      backgroundColor: 'rgba(10,9,8,0.55)',
      borderWidth: 1,
      borderColor: colors.accentBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    featuredMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: space.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.stageHairline,
    },
    featuredStats: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    featuredMin: {
      color: colors.stageMuted,
      fontVariant: ['tabular-nums'],
    },
    featuredSep: { color: colors.stageMuted },
    featuredCap: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
    playPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.accentBright,
      paddingHorizontal: space.md,
      paddingVertical: 6,
      borderRadius: radius.pill,
    },
    playPillText: {
      color: colors.onAccent,
      fontFamily: fonts.uiBold,
    },
    card: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.hairline,
      borderTopColor: colors.surfaceHighlight,
      padding: space.lg,
      gap: space.md,
      ...elevation('card', isDark),
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
    },
    iconBox: {
      width: 38,
      height: 38,
      borderRadius: radius.sm,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    capPill: {
      paddingHorizontal: space.sm,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
    },
    capText: {
      color: colors.accentText,
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
    copy: {
      gap: 3,
    },
    tagline: {
      color: colors.muted,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: space.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.hairline,
    },
    minMuted: {
      color: colors.muted,
      fontVariant: ['tabular-nums'],
    },
  });
