import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { peso } from '../format';
import { GAME_CONFIG, type GameId } from '../games/config';
import { haptic } from '../haptics';
import { useTheme } from '../hooks';
import { useStore } from '../store';
import { radius, space, type ThemeColors } from '../theme';
import { Chip, Text } from './ui';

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
        <Text variant="caption" style={styles.limits}>
          {peso(min)} to {peso(max)}
        </Text>
      </View>
      <View style={styles.stepper}>
        <Chip
          label="−"
          accessibilityLabel="Decrease bet"
          disabled={disabled || value <= min}
          onPress={() => set(value - step)}
          style={styles.stepBtn}
        />
        <View style={styles.amountBox}>
          <Text variant="money" style={styles.amount}>
            {peso(value)}
          </Text>
        </View>
        <Chip
          label="+"
          accessibilityLabel="Increase bet"
          disabled={disabled || value >= max}
          onPress={() => set(value + step)}
          style={styles.stepBtn}
        />
        <Chip
          label="Max"
          accessibilityLabel="Bet maximum"
          disabled={disabled || top < min}
          onPress={() => set(top)}
          style={styles.maxBtn}
        />
      </View>
      <View style={styles.quick}>
        {QUICK.filter((amount) => amount >= min && amount <= max).map((amount) => (
          <Chip
            key={amount}
            label={peso(amount)}
            active={value === amount}
            disabled={disabled}
            onPress={() => set(amount)}
            style={styles.quickChip}
          />
        ))}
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
    label: { color: colors.secondary },
    limits: { color: colors.muted, fontVariant: ['tabular-nums'] },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    stepBtn: { width: 44, minHeight: 44, paddingHorizontal: 0 },
    maxBtn: { minHeight: 44 },
    amountBox: {
      flex: 1,
      minHeight: 44,
      borderRadius: radius.sm,
      backgroundColor: colors.recessed,
      borderWidth: 1,
      borderColor: colors.hairline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    amount: {
      textAlign: 'center',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    quick: { flexDirection: 'row', gap: space.sm },
    quickChip: { flex: 1 },
  });
