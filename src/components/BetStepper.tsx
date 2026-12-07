import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { peso } from '../format';
import { GAME_CONFIG, type GameId } from '../games/config';
import { haptic } from '../haptics';
import { useTheme } from '../hooks';
import { useStore } from '../store';
import { fonts, radius, space, type ThemeColors } from '../theme';
import { Chip, PressableScale, Text } from './ui';

const QUICK = [10, 50, 100, 500];

export function BetStepper({
  game,
  value,
  onChange,
  disabled = false,
}: {
  game: GameId;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const { min, max } = GAME_CONFIG[game];
  const balance = useStore((state) => state.wallet.balance);
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const top = Math.min(max, Math.max(min, balance));
  const step = value >= 1000 ? 100 : value >= 100 ? 50 : 10;
  const exceedsBalance = value > balance;

  const set = (next: number) => {
    haptic('selection');
    onChange(Math.min(max, Math.max(min, Math.floor(next))));
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text variant="label" style={styles.label}>
          Stake
        </Text>
        <Text
          variant="caption"
          style={[styles.limits, exceedsBalance && styles.limitsWarn]}
        >
          {exceedsBalance ? 'Exceeds balance' : `${peso(min)} – ${peso(max)}`}
        </Text>
      </View>

      <View style={styles.row}>
        <View
          style={[styles.stepperTrack, exceedsBalance && styles.stepperWarn]}
        >
          <PressableScale
            scaleTo={0.94}
            accessibilityRole="button"
            accessibilityLabel="Decrease bet"
            accessibilityState={{ disabled: disabled || value <= min }}
            disabled={disabled || value <= min}
            onPress={() => set(value - step)}
            style={[
              styles.stepBtn,
              (disabled || value <= min) && styles.disabled,
            ]}
          >
            <MaterialCommunityIcons
              name="minus"
              size={18}
              color={colors.text}
            />
          </PressableScale>

          <View style={styles.divider} />

          <View style={styles.amountBox}>
            <Text
              variant="money"
              style={[styles.amount, exceedsBalance && styles.amountWarn]}
              numberOfLines={1}
            >
              {peso(value)}
            </Text>
          </View>

          <View style={styles.divider} />

          <PressableScale
            scaleTo={0.94}
            accessibilityRole="button"
            accessibilityLabel="Increase bet"
            accessibilityState={{ disabled: disabled || value >= max }}
            disabled={disabled || value >= max}
            onPress={() => set(value + step)}
            style={[
              styles.stepBtn,
              (disabled || value >= max) && styles.disabled,
            ]}
          >
            <MaterialCommunityIcons name="plus" size={18} color={colors.text} />
          </PressableScale>
        </View>

        <Chip
          label="Max"
          active={value === top && top > min}
          accessibilityLabel="Bet maximum"
          disabled={disabled || top < min}
          onPress={() => set(top)}
          style={styles.maxBtn}
        />
      </View>

      <View style={styles.quick}>
        {QUICK.filter((amount) => amount >= min && amount <= max).map(
          (amount) => (
            <Chip
              key={amount}
              label={peso(amount)}
              active={value === amount}
              disabled={disabled}
              onPress={() => set(amount)}
              style={styles.quickChip}
            />
          ),
        )}
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: { gap: space.md },
    head: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    label: { color: colors.secondary, fontFamily: fonts.ui },
    limits: { color: colors.muted, fontVariant: ['tabular-nums'] },
    limitsWarn: { color: colors.negative, fontFamily: fonts.ui },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    stepperTrack: {
      flex: 1,
      minHeight: 46,
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: radius.md,
      backgroundColor: colors.recessed,
      borderWidth: 1,
      borderColor: colors.hairlineStrong,
      overflow: 'hidden',
    },
    stepperWarn: {
      borderColor: colors.negativeBorder,
    },
    stepBtn: {
      width: 46,
      height: 46,
      alignItems: 'center',
      justifyContent: 'center',
    },
    divider: {
      width: StyleSheet.hairlineWidth,
      height: 22,
      backgroundColor: colors.hairlineStrong,
    },
    disabled: { opacity: 0.32 },
    maxBtn: { minHeight: 46, paddingHorizontal: space.lg, borderRadius: radius.md },
    amountBox: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: space.sm,
    },
    amount: {
      textAlign: 'center',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    amountWarn: {
      color: colors.negative,
    },
    quick: { flexDirection: 'row', gap: space.sm },
    quickChip: { flex: 1 },
  });
