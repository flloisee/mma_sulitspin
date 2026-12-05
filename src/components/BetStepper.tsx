import { StyleSheet, View } from 'react-native';
import { haptic } from '../haptics';
import { peso } from '../format';
import { GAME_CONFIG, type GameId } from '../games/config';
import { useStore } from '../store';
import { colors } from '../theme';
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
  const balance = useStoreBalance();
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
          Taya
        </Text>
        <Text variant="caption" style={styles.limits}>
          {peso(min)} – {peso(max)}
        </Text>
      </View>
      <View style={styles.stepper}>
        <Chip
          label="−"
          accessibilityLabel="Decrease bet"
          disabled={disabled || value <= min}
          onPress={() => set(value - step)}
        />
        <Text variant="money" style={styles.amount}>
          {peso(value)}
        </Text>
        <Chip
          label="+"
          accessibilityLabel="Increase bet"
          disabled={disabled || value >= max}
          onPress={() => set(value + step)}
        />
        <Chip
          label="Max"
          accessibilityLabel="Bet maximum"
          disabled={disabled || top < min}
          onPress={() => set(top)}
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
          />
        ))}
      </View>
    </View>
  );
}

function useStoreBalance() {
  return useStore((state) => state.wallet.balance);
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  limits: { color: colors.muted, fontVariant: ['tabular-nums'] },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  amount: { flex: 1, textAlign: 'center', fontVariant: ['tabular-nums'] },
  quick: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
