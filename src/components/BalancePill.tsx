import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { peso } from '../format';
import { haptic } from '../haptics';
import { useTheme } from '../hooks';
import { useStore } from '../store';
import { fonts, radius, space, type ThemeColors } from '../theme';
import { PressableScale, Text } from './ui';

export function BalancePill({ compact = false }: { compact?: boolean }) {
  const balance = useStore((state) => state.wallet.balance);
  const hidden = useStore((state) => state.settings.hideBalance);
  const setHideBalance = useStore((state) => state.setHideBalance);
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      <PressableScale
        scaleTo={0.97}
        accessibilityRole="button"
        accessibilityLabel={
          hidden ? 'Show balance' : `Balance ${peso(balance)}, tap to hide`
        }
        hitSlop={6}
        onPress={() => {
          haptic('selection');
          setHideBalance(!hidden);
        }}
        style={styles.balanceHit}
      >
        <Text
          variant="label"
          style={[styles.value, compact && styles.valueCompact]}
          numberOfLines={1}
        >
          {hidden ? '₱••••' : peso(balance)}
        </Text>
        <MaterialCommunityIcons
          name={hidden ? 'eye-off-outline' : 'eye-outline'}
          size={16}
          color={colors.muted}
        />
      </PressableScale>
      <PressableScale
        scaleTo={0.94}
        accessibilityRole="button"
        accessibilityLabel="Cash in"
        hitSlop={6}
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

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      paddingLeft: space.md,
      paddingRight: space.xs,
      paddingVertical: space.xs,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
    },
    compact: {
      paddingLeft: space.md,
    },
    balanceHit: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      paddingVertical: space.xs,
    },
    value: {
      color: colors.text,
      fontFamily: fonts.display,
      fontSize: 15,
      lineHeight: 20,
      fontVariant: ['tabular-nums'],
    },
    valueCompact: {
      fontSize: 14,
      lineHeight: 18,
    },
    addBtn: {
      width: 28,
      height: 28,
      borderRadius: radius.sm,
      backgroundColor: colors.actionBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
