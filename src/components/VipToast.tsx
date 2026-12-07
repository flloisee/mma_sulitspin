import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../haptics';
import { useTheme } from '../hooks';
import { DURATION, EASE_OUT, project, rubberband, SPRING } from '../motion';
import { useStore } from '../store';
import { elevation, fonts, radius, space, type ThemeColors } from '../theme';
import { vipTier } from '../vip';
import { BrandMark } from './BrandMark';
import { Text } from './ui';

export function VipToast() {
  const wagered = useStore((state) => state.wallet.lifetimeWagered);
  const tier = vipTier(wagered).current.name;
  const previous = useRef(tier);
  const [announced, setAnnounced] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-18);
  const scale = useSharedValue(0.95);
  const dragStart = useSharedValue(0);

  const clearToast = useCallback(() => {
    setAnnounced(null);
  }, []);

  useEffect(() => {
    if (previous.current === tier) return;
    previous.current = tier;
    setAnnounced(tier);
    haptic('success');
    opacity.set(0);
    translateY.set(reduced ? 0 : -18);
    scale.set(reduced ? 1 : 0.95);
    opacity.set(withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }));
    if (!reduced) {
      translateY.set(withSpring(0, SPRING.settle));
      scale.set(withSpring(1, SPRING.settle));
    }

    const fadeTimer = setTimeout(() => {
      opacity.set(withTiming(0, { duration: DURATION.exit, easing: EASE_OUT }));
      if (!reduced) {
        translateY.set(
          withTiming(-16, { duration: DURATION.exit, easing: EASE_OUT }),
        );
      }
    }, 2600);
    const hideTimer = setTimeout(() => setAnnounced(null), 2820);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [tier, reduced, opacity, translateY, scale]);

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onActivate: () => {
      cancelAnimation(translateY);
      dragStart.set(translateY.get());
    },
    onUpdate: (e) => {
      const next = dragStart.get() + e.translationY;
      translateY.set(next <= 0 ? next : rubberband(next, 64));
    },
    onDeactivate: (e) => {
      const projected = translateY.get() + project(e.velocityY);
      if (projected < -28) {
        opacity.set(
          withTiming(0, { duration: DURATION.exit, easing: EASE_OUT }),
        );
        translateY.set(
          withTiming(
            -56,
            { duration: DURATION.exit, easing: EASE_OUT },
            (done) => {
              if (done) scheduleOnRN(clearToast);
            },
          ),
        );
      } else {
        translateY.set(withSpring(0, SPRING.settle));
      }
    },
  });

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: translateY.get() }, { scale: scale.get() }],
  }));

  if (!announced) return null;
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessibilityLiveRegion="polite"
        style={[styles.wrap, { top: insets.top + space.sm }, animStyle]}
      >
        <View style={styles.iconRing}>
          <BrandMark
            size={16}
            color={colors.stageMuted}
            accent={colors.accentBright}
          />
        </View>
        <View style={styles.copy}>
          <Text variant="micro" style={styles.kicker}>
            Tier unlocked
          </Text>
          <Text variant="label" style={styles.text}>
            VIP {announced} reached
          </Text>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    wrap: {
      position: 'absolute',
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      backgroundColor: colors.stageBg,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      paddingLeft: space.sm,
      paddingRight: space.lg,
      paddingVertical: space.sm,
      borderRadius: radius.pill,
      zIndex: 30,
      ...elevation('floating', isDark),
    },
    iconRing: {
      width: 30,
      height: 30,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    copy: { gap: 1 },
    kicker: { color: colors.accentBright, fontFamily: fonts.uiBold },
    text: { color: colors.stageText, fontFamily: fonts.uiBold },
  });
