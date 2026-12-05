import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { colors, radius } from '../theme';
import { vipTier } from '../vip';
import { Text } from './ui';

export function VipToast() {
  const wagered = useStore((state) => state.wallet.lifetimeWagered);
  const tier = vipTier(wagered).current.name;
  const previous = useRef(tier);
  const [announced, setAnnounced] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (previous.current === tier) return;
    previous.current = tier;
    setAnnounced(tier);
    const timer = setTimeout(() => setAnnounced(null), 2600);
    return () => clearTimeout(timer);
  }, [tier]);

  if (!announced) return null;
  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.wrap, { top: insets.top + 10 }]}
    >
      <Text variant="label" style={styles.text}>
        VIP {announced} unlocked ✨
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: colors.gold,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    zIndex: 30,
  },
  text: { color: colors.ink, fontFamily: 'Inter_600SemiBold' },
});
