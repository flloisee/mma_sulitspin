import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { multiplierText, peso } from '../format';
import { useTheme } from '../hooks';
import { DURATION, EASE_OUT } from '../motion';
import type { Txn } from '../store';
import { fonts, radius, space, type ThemeColors } from '../theme';
import { BrandMark } from './BrandMark';
import { Button, Text } from './ui';

export function WinOverlay({ txn, onClose }: { txn: Txn; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const reduced = useReducedMotion();
  const backdrop = useSharedValue(0);
  const scale = useSharedValue(reduced ? 1 : 0.95);
  const mult = txn.payout / txn.stake;
  const tierLabel = mult >= 50 ? 'Mega win' : 'Big win';

  useEffect(() => {
    backdrop.set(withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }));
    if (!reduced) {
      scale.set(withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }));
    }
  }, [backdrop, scale, reduced]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.get(),
  }));

  const ticketStyle = useAnimatedStyle(() => ({
    opacity: backdrop.get(),
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Animated.View
      style={[styles.overlay, backdropStyle]}
      accessibilityViewIsModal
    >
      <Animated.View style={[styles.ticket, ticketStyle]}>
        <BrandMark
          size={40}
          color={colors.stageMuted}
          accent={colors.accentBright}
        />
        <Text variant="label" style={styles.kicker}>
          {tierLabel}
        </Text>
        <Text variant="display" style={styles.amount}>
          {peso(txn.payout)}
        </Text>
        <View style={styles.divider} />
        <Text variant="label" style={styles.multText}>
          {multiplierText(mult)} on {peso(txn.stake)} stake
        </Text>
        <Button
          title="Collect payout"
          variant="accent"
          onPress={onClose}
          accessibilityLabel="Collect big win"
          style={styles.claim}
        />
      </Animated.View>
    </Animated.View>
  );
}

const makeStyles = (colors: ThemeColors) =>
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
      backgroundColor: colors.stageBg,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      padding: space.xxl,
      alignItems: 'center',
      gap: space.md,
    },
    kicker: {
      color: colors.stageMuted,
    },
    amount: {
      fontFamily: fonts.display,
      fontSize: 44,
      lineHeight: 50,
      letterSpacing: -0.8,
      color: colors.accentBright,
      fontVariant: ['tabular-nums'],
    },
    divider: {
      alignSelf: 'stretch',
      height: 1,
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
