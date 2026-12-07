import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks';
import { DURATION, EASE_OUT } from '../motion';
import { useStore } from '../store';
import { fonts, radius, space, type ThemeColors } from '../theme';
import { vipTier } from '../vip';
import { BrandMark } from './BrandMark';
import { Text } from './ui';

export function VipToast() {
  const wagered = useStore((state) => state.wallet.lifetimeWagered);
  const tier = vipTier(wagered).current.name;
  const previous = useRef(tier);
  const [announced, setAnnounced] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-12);

  useEffect(() => {
    if (previous.current === tier) return;
    previous.current = tier;
    setAnnounced(tier);
    opacity.set(0);
    translateY.set(reduced ? 0 : -12);
    opacity.set(withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }));
    if (!reduced) {
      translateY.set(withTiming(0, { duration: DURATION.enter, easing: EASE_OUT }));
    }

    const fadeTimer = setTimeout(() => {
      opacity.set(withTiming(0, { duration: DURATION.exit, easing: EASE_OUT }));
      if (!reduced) {
        translateY.set(
          withTiming(-8, { duration: DURATION.exit, easing: EASE_OUT }),
        );
      }
    }, 2400);
    const hideTimer = setTimeout(() => setAnnounced(null), 2620);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [tier, reduced, opacity, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: translateY.get() }],
  }));

  if (!announced) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.wrap, { top: insets.top + space.md }, animStyle]}
    >
      <BrandMark
        size={18}
        color={colors.stageMuted}
        accent={colors.accentBright}
      />
      <Text variant="label" style={styles.text}>
        VIP {announced} reached
      </Text>
    </Animated.View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      position: 'absolute',
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      backgroundColor: colors.stageBg,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      paddingHorizontal: space.lg,
      paddingVertical: space.md,
      borderRadius: radius.md,
      zIndex: 30,
    },
    text: { color: colors.stageText, fontFamily: fonts.uiBold },
  });
