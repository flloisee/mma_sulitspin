import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { multiplierText, peso, signedPeso } from '../format';
import { useTheme } from '../hooks';
import { DURATION, EASE_OUT } from '../motion';
import type { Txn } from '../store';
import { fonts, radius, space, type ThemeColors } from '../theme';
import { Text } from './ui';

export function ResultBanner({ txn }: { txn: Txn }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(reduced ? 0 : 6);
  const scale = useSharedValue(reduced ? 1 : 0.97);

  useEffect(() => {
    opacity.set(0);
    translateY.set(reduced ? 0 : 6);
    scale.set(reduced ? 1 : 0.97);
    opacity.set(withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }));
    if (!reduced) {
      translateY.set(
        withTiming(0, { duration: DURATION.enter, easing: EASE_OUT }),
      );
      scale.set(withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }));
    }
  }, [txn.id, reduced, opacity, translateY, scale]);

  const enterStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: translateY.get() }, { scale: scale.get() }],
  }));

  const won = txn.payout > 0;
  const crashed = txn.game === 'crash' && !won;
  const title = won
    ? `Won ${multiplierText(txn.payout / txn.stake)}`
    : crashed
      ? 'Crashed'
      : 'No win';
  const toneColor = won
    ? colors.positive
    : crashed
      ? colors.negative
      : colors.secondary;
  const iconName = won
    ? 'check-circle'
    : crashed
      ? 'alert-circle'
      : 'minus-circle-outline';

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        styles.wrap,
        won ? styles.winWrap : crashed ? styles.crashWrap : styles.lossWrap,
        enterStyle,
      ]}
    >
      <View style={styles.row}>
        <View style={styles.titleRow}>
          <MaterialCommunityIcons name={iconName} size={18} color={toneColor} />
          <Text variant="heading" style={{ color: toneColor }}>
            {title}
          </Text>
        </View>
        <Text
          variant="heading"
          style={[
            styles.net,
            { color: won ? colors.positive : colors.negative },
          ]}
        >
          {signedPeso(txn.amount)}
        </Text>
      </View>
      <Text variant="caption" style={styles.detail}>
        Stake {peso(txn.stake)} · Payout {peso(txn.payout)}
      </Text>
    </Animated.View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      borderRadius: radius.md,
      borderWidth: 1,
      paddingHorizontal: space.lg,
      paddingVertical: space.md,
      gap: space.xs,
    },
    winWrap: {
      backgroundColor: colors.positiveSoft,
      borderColor: colors.positiveBorder,
    },
    crashWrap: {
      backgroundColor: colors.negativeSoft,
      borderColor: colors.negativeBorder,
    },
    lossWrap: {
      backgroundColor: colors.surface,
      borderColor: colors.hairline,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.md,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    net: { fontFamily: fonts.display, fontVariant: ['tabular-nums'] },
    detail: { color: colors.secondary, fontVariant: ['tabular-nums'] },
  });
