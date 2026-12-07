import type { ReactNode } from 'react';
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
import { fonts, radius, space, type ThemeColors, typeScale } from '../theme';

type Variant = keyof typeof typeScale;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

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

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        if (!disabled && !reduced) {
          scale.set(
            withTiming(scaleTo, {
              duration: DURATION.press,
              easing: EASE_OUT,
            }),
          );
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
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
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <SafeAreaView edges={['top']} style={[styles.screen, style]}>
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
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
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={styles.sectionHeader}>
      <Text variant="heading">{title}</Text>
      {action}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'accent' | 'crimson' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const inactive = disabled || loading;

  const textColor =
    variant === 'primary'
      ? colors.actionText
      : variant === 'accent'
        ? colors.onAccent
        : variant === 'crimson'
          ? colors.stageText
          : variant === 'danger'
            ? colors.negative
            : colors.text;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      style={[
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'accent' && styles.buttonAccent,
        variant === 'crimson' && styles.buttonCrimson,
        variant === 'ghost' && styles.buttonGhost,
        variant === 'danger' && styles.buttonDanger,
        inactive && styles.inactive,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text variant="label" style={[styles.buttonText, { color: textColor }]}>
          {title}
        </Text>
      )}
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
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <PressableScale
      scaleTo={0.96}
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

const makeStyles = (colors: ThemeColors) =>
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
      padding: space.lg,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: space.xs,
    },
    button: {
      minHeight: 48,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: space.xl,
    },
    buttonPrimary: {
      backgroundColor: colors.actionBg,
    },
    buttonAccent: {
      backgroundColor: colors.accent,
    },
    buttonCrimson: {
      backgroundColor: colors.negative,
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
    buttonText: { fontFamily: fonts.uiBold, fontSize: 15, lineHeight: 20 },
    inactive: { opacity: 0.42 },
    chip: {
      minHeight: 36,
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
