import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps, ReactNode } from 'react';
import { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../hooks';
import { DURATION, EASE_OUT } from '../motion';
import {
  elevation,
  fonts,
  radius,
  space,
  type ThemeColors,
  typeScale,
} from '../theme';

type Variant = keyof typeof typeScale;
type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const PRESS_RETENTION = { top: 16, right: 16, bottom: 16, left: 16 };
const CHIP_HIT_SLOP = { top: 4, right: 2, bottom: 4, left: 2 };

export function PressableScale({
  scaleTo = 0.97,
  disabled,
  onPressIn,
  onPressOut,
  style,
  children,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  return (
    <AnimatedPressable
      pressRetentionOffset={PRESS_RETENTION}
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        if (!disabled) {
          opacity.set(
            withTiming(0.88, { duration: DURATION.press, easing: EASE_OUT }),
          );
          if (!reduced) {
            scale.set(
              withTiming(scaleTo, {
                duration: DURATION.press,
                easing: EASE_OUT,
              }),
            );
          }
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        opacity.set(
          withTiming(1, { duration: DURATION.press, easing: EASE_OUT }),
        );
        if (!reduced) {
          scale.set(
            withTiming(1, {
              duration: DURATION.press,
              easing: EASE_OUT,
            }),
          );
        }
        onPressOut?.(event);
      }}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}

export function Text({
  variant = 'body',
  style,
  ...rest
}: TextProps & { variant?: Variant }) {
  const { colors } = useTheme();
  return (
    <RNText
      {...rest}
      style={[typeScale[variant] as TextStyle, { color: colors.text }, style]}
    />
  );
}

export function Screen({
  children,
  scroll = true,
  contentStyle,
  style,
}: {
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  return (
    <SafeAreaView edges={['top']} style={[styles.screen, style]}>
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, contentStyle]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionCopy}>
        <Text variant="heading">{title}</Text>
        {subtitle ? (
          <Text variant="caption" style={styles.sectionSubtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled = false,
  loading = false,
  style,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'accent' | 'crimson' | 'positive' | 'ghost' | 'danger';
  size?: 'md' | 'sm';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const inactive = disabled || loading;

  const textColor =
    variant === 'primary'
      ? colors.actionText
      : variant === 'accent'
        ? colors.onAccent
        : variant === 'crimson' || variant === 'positive'
          ? colors.stageText
          : variant === 'danger'
            ? colors.negative
            : colors.text;

  const body = loading ? (
    <ActivityIndicator color={textColor} size="small" />
  ) : (
    <View style={styles.buttonInner}>
      {icon ? (
        <MaterialCommunityIcons name={icon} size={18} color={textColor} />
      ) : null}
      <Text
        variant="label"
        style={[
          styles.buttonText,
          size === 'sm' && styles.buttonTextSm,
          { color: textColor },
        ]}
      >
        {title}
      </Text>
    </View>
  );

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      style={[
        styles.button,
        size === 'sm' && styles.buttonSm,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'accent' && styles.buttonAccent,
        variant === 'crimson' && styles.buttonCrimson,
        variant === 'positive' && styles.buttonPositive,
        variant === 'ghost' && styles.buttonGhost,
        variant === 'danger' && styles.buttonDanger,
        inactive && styles.inactive,
        style,
      ]}
    >
      {variant === 'accent' ? (
        <LinearGradient
          colors={[colors.accentBright, colors.accent, colors.accentDeep]}
          locations={[0, 0.38, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {body}
    </PressableScale>
  );
}

export function Chip({
  label,
  active = false,
  disabled = false,
  onPress,
  accessibilityLabel,
  style,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  return (
    <PressableScale
      scaleTo={0.96}
      hitSlop={CHIP_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.chip,
        active && styles.chipActive,
        disabled && styles.inactive,
        style,
      ]}
    >
      <Text
        variant="label"
        style={[
          styles.chipText,
          active && { color: colors.actionText, fontFamily: fonts.uiBold },
        ]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.ink },
    fill: { flex: 1 },
    content: {
      paddingHorizontal: space.xl,
      paddingTop: space.md,
      paddingBottom: space.section,
      gap: space.xl,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.hairline,
      borderTopColor: colors.surfaceHighlight,
      padding: space.lg,
      ...elevation('card', isDark),
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: space.xs,
      gap: space.md,
    },
    sectionCopy: { gap: 2, flex: 1 },
    sectionSubtitle: { color: colors.muted },
    button: {
      minHeight: 50,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: space.xl,
      overflow: 'hidden',
    },
    buttonSm: {
      minHeight: 40,
      borderRadius: radius.sm,
      paddingHorizontal: space.lg,
    },
    buttonInner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.sm,
    },
    buttonPrimary: {
      backgroundColor: colors.actionBg,
      borderWidth: 1,
      borderColor: colors.actionBg,
    },
    buttonAccent: {
      backgroundColor: colors.accent,
      borderWidth: 1,
      borderColor: 'rgba(255,244,214,0.34)',
    },
    buttonCrimson: {
      backgroundColor: colors.negative,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.16)',
    },
    buttonPositive: {
      backgroundColor: colors.positive,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.16)',
    },
    buttonGhost: {
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
    },
    buttonDanger: {
      backgroundColor: colors.negativeSoft,
      borderWidth: 1,
      borderColor: colors.negativeBorder,
    },
    buttonText: {
      fontFamily: fonts.uiBold,
      fontSize: 15,
      lineHeight: 20,
      letterSpacing: -0.1,
    },
    buttonTextSm: {
      fontSize: 14,
      lineHeight: 18,
    },
    inactive: { opacity: 0.4 },
    chip: {
      minHeight: 40,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: radius.sm,
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.hairline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipActive: {
      backgroundColor: colors.actionBg,
      borderColor: colors.actionBg,
    },
    chipText: {
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
  });
