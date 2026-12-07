import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { peso } from '../format';
import { haptic } from '../haptics';
import { useTheme } from '../hooks';
import { DURATION, EASE_OUT } from '../motion';
import { useStore } from '../store';
import { elevation, fonts, radius, space, type ThemeColors } from '../theme';
import { PressableScale, Text } from './ui';

export function BalancePill({ compact = false }: { compact?: boolean }) {
  const balance = useStore((state) => state.wallet.balance);
  const hidden = useStore((state) => state.settings.hideBalance);
  const setHideBalance = useStore((state) => state.setHideBalance);
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const reduced = useReducedMotion();
  const prevBalance = useRef(balance);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (balance > prevBalance.current && !hidden && !reduced) {
      pulse.set(
        withSequence(
          withTiming(1.07, { duration: DURATION.press, easing: EASE_OUT }),
          withTiming(1, { duration: DURATION.state, easing: EASE_OUT }),
        ),
      );
    }
    prevBalance.current = balance;
  }, [balance, hidden, reduced, pulse]);

  const valueAnim = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.get() }],
  }));

  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      <PressableScale
        scaleTo={0.97}
        accessibilityRole="button"
        accessibilityLabel={
          hidden ? 'Show balance' : `Balance ${peso(balance)}, tap to hide`
        }
        hitSlop={8}
        onPress={() => {
          haptic('selection');
          setHideBalance(!hidden);
        }}
        style={styles.balanceHit}
      >
        <Animated.View style={valueAnim}>
          <Text
            variant="label"
            style={[styles.value, compact && styles.valueCompact]}
            numberOfLines={1}
          >
            {hidden ? '₱••••' : peso(balance)}
          </Text>
        </Animated.View>
        <MaterialCommunityIcons
          name={hidden ? 'eye-off-outline' : 'eye-outline'}
          size={15}
          color={colors.muted}
        />
      </PressableScale>
      <PressableScale
        scaleTo={0.92}
        accessibilityRole="button"
        accessibilityLabel="Cash in"
        hitSlop={8}
        onPress={() => {
          haptic('light');
          router.push('/deposit');
        }}
        style={styles.addBtn}
      >
        <MaterialCommunityIcons
          name="plus"
          size={16}
          color={colors.actionText}
        />
      </PressableScale>
    </View>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    wrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      backgroundColor: colors.surface,
      borderRadius: radius.pill,
      paddingLeft: space.md + 2,
      paddingRight: 5,
      paddingVertical: 4,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
      ...elevation('card', isDark),
    },
    compact: {
      paddingLeft: space.md,
    },
    balanceHit: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 4,
    },
    value: {
      color: colors.text,
      fontFamily: fonts.display,
      fontSize: 15,
      lineHeight: 20,
      letterSpacing: -0.2,
      fontVariant: ['tabular-nums'],
    },
    valueCompact: {
      fontSize: 14,
      lineHeight: 18,
    },
    addBtn: {
      width: 30,
      height: 30,
      borderRadius: radius.pill,
      backgroundColor: colors.actionBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
