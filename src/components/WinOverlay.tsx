import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { multiplierText, peso } from '../format';
import { haptic } from '../haptics';
import { useTheme } from '../hooks';
import {
  DURATION,
  EASE_OUT,
  project,
  rubberband,
  SPRING,
} from '../motion';
import type { Txn } from '../store';
import { elevation, fonts, radius, space, type ThemeColors } from '../theme';
import { BrandMark } from './BrandMark';
import { Button, Text } from './ui';

const DISMISS_DISTANCE = 260;

export function WinOverlay({ txn, onClose }: { txn: Txn; onClose: () => void }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const reduced = useReducedMotion();
  const backdrop = useSharedValue(0);
  const scale = useSharedValue(reduced ? 1 : 0.92);
  const translateY = useSharedValue(reduced ? 0 : 18);
  const dragStart = useSharedValue(0);
  const closing = useRef(false);

  const mult = txn.payout / txn.stake;
  const tierLabel = mult >= 50 ? 'Mega win' : 'Big win';

  useEffect(() => {
    haptic('medium');
    backdrop.set(withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }));
    if (!reduced) {
      scale.set(withSpring(1, SPRING.settle));
      translateY.set(withSpring(0, SPRING.settle));
    }
  }, [backdrop, scale, translateY, reduced]);

  const finishClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const dismiss = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    haptic('light');
    backdrop.set(
      withTiming(0, { duration: DURATION.exit, easing: EASE_OUT }, (done) => {
        if (done) scheduleOnRN(finishClose);
      }),
    );
    if (!reduced) {
      scale.set(withTiming(0.95, { duration: DURATION.exit, easing: EASE_OUT }));
      translateY.set(
        withTiming(16, { duration: DURATION.exit, easing: EASE_OUT }),
      );
    }
  }, [backdrop, scale, translateY, reduced, finishClose]);

  const pan = usePanGesture({
    activeOffsetY: [-10, 10],
    onActivate: () => {
      cancelAnimation(translateY);
      dragStart.set(translateY.get());
    },
    onUpdate: (e) => {
      const next = dragStart.get() + e.translationY;
      translateY.set(next >= 0 ? next : rubberband(next, 160));
    },
    onDeactivate: (e) => {
      const projected = translateY.get() + project(e.velocityY);
      if (projected > 110) {
        backdrop.set(
          withTiming(0, { duration: DURATION.exit, easing: EASE_OUT }),
        );
        translateY.set(
          withSpring(
            DISMISS_DISTANCE,
            {
              duration: 260,
              dampingRatio: 1,
              velocity: e.velocityY,
              overshootClamping: true,
            },
            (done) => {
              if (done) scheduleOnRN(finishClose);
            },
          ),
        );
      } else {
        translateY.set(
          withSpring(0, {
            ...SPRING.momentum,
            velocity: e.velocityY,
          }),
        );
        scheduleOnRN(haptic, 'light');
      }
    },
  });

  const backdropStyle = useAnimatedStyle(() => {
    const dragFade = interpolate(
      translateY.get(),
      [0, DISMISS_DISTANCE],
      [1, 0],
      Extrapolation.CLAMP,
    );
    return { opacity: backdrop.get() * dragFade };
  });

  const ticketStyle = useAnimatedStyle(() => ({
    opacity: backdrop.get(),
    transform: [{ translateY: translateY.get() }, { scale: scale.get() }],
  }));

  return (
    <Animated.View
      style={[styles.overlay, backdropStyle]}
      accessibilityViewIsModal
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss big win"
        onPress={dismiss}
        style={StyleSheet.absoluteFill}
      />
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.ticket, ticketStyle]}>
          <LinearGradient
            colors={[colors.stageSurface, colors.stageBg, colors.stageDeep]}
            locations={[0, 0.45, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.grabber} />
          <View style={styles.emblemRing}>
            <BrandMark
              size={34}
              color={colors.stageMuted}
              accent={colors.accentBright}
            />
          </View>
          <View style={styles.kickerPill}>
            <Text variant="micro" style={styles.kicker}>
              {tierLabel}
            </Text>
          </View>
          <Text variant="hero" style={styles.amount}>
            {peso(txn.payout)}
          </Text>
          <View style={styles.divider} />
          <Text variant="label" style={styles.multText}>
            {multiplierText(mult)} on {peso(txn.stake)} stake
          </Text>
          <Button
            title="Collect payout"
            variant="accent"
            onPress={dismiss}
            accessibilityLabel="Collect big win"
            style={styles.claim}
          />
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    overlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
      padding: space.xxl,
      zIndex: 20,
      backgroundColor: colors.overlayScrim,
    },
    ticket: {
      width: '100%',
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      borderTopColor: colors.stageHighlight,
      paddingHorizontal: space.xxl,
      paddingTop: space.md,
      paddingBottom: space.xxl,
      alignItems: 'center',
      gap: space.md,
      overflow: 'hidden',
      ...elevation('floating', isDark),
    },
    grabber: {
      width: 38,
      height: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.stageHairline,
      marginBottom: space.sm,
    },
    emblemRing: {
      width: 64,
      height: 64,
      borderRadius: radius.pill,
      backgroundColor: 'rgba(229,169,36,0.12)',
      borderWidth: 1,
      borderColor: colors.accentBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    kickerPill: {
      paddingHorizontal: space.md,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      borderWidth: 1,
      borderColor: colors.accentBorder,
    },
    kicker: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
    },
    amount: {
      fontFamily: fonts.display,
      fontSize: 46,
      lineHeight: 52,
      letterSpacing: -1,
      color: colors.accentBright,
      fontVariant: ['tabular-nums'],
    },
    divider: {
      alignSelf: 'stretch',
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.stageHairline,
      marginVertical: space.xs,
    },
    multText: {
      color: colors.stageText,
      fontVariant: ['tabular-nums'],
      marginBottom: space.sm,
    },
    claim: {
      alignSelf: 'stretch',
    },
  });
