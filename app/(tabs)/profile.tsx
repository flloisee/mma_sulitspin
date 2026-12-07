import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import { useMemo } from 'react';
import { Alert, Pressable, StyleSheet, Switch, View } from 'react-native';
import { BrandMark } from '../../src/components/BrandMark';
import {
  Card,
  PressableScale,
  Screen,
  SectionHeader,
  Text,
} from '../../src/components/ui';
import { maskMobile, peso } from '../../src/format';
import { VIP_TIERS } from '../../src/games/config';
import { haptic } from '../../src/haptics';
import { useTheme } from '../../src/hooks';
import { useStore } from '../../src/store';
import {
  elevation,
  fonts,
  radius,
  space,
  type ThemeColors,
} from '../../src/theme';
import { vipTier } from '../../src/vip';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

function SettingRow({
  icon,
  title,
  subtitle,
  value,
  onChange,
  divider = false,
  colors,
  styles,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (next: boolean) => void;
  divider?: boolean;
  colors: ThemeColors;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <PressableScale
      scaleTo={0.99}
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityState={{ checked: value }}
      onPress={() => {
        haptic('selection');
        onChange(!value);
      }}
      style={[styles.settingRow, divider && styles.settingDivider]}
    >
      <View style={styles.settingIcon}>
        <MaterialCommunityIcons name={icon} size={18} color={colors.secondary} />
      </View>
      <View style={styles.settingCopy}>
        <Text variant="body" style={styles.settingTitle}>
          {title}
        </Text>
        <Text variant="caption" style={styles.muted}>
          {subtitle}
        </Text>
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={(next) => {
          haptic('selection');
          onChange(next);
        }}
        trackColor={{ false: colors.recessed, true: colors.accent }}
        thumbColor={colors.surface}
      />
    </PressableScale>
  );
}

export default function Profile() {
  const session = useStore((state) => state.session);
  const wallet = useStore((state) => state.wallet);
  const haptics = useStore((state) => state.settings.haptics);
  const hideBalance = useStore((state) => state.settings.hideBalance);
  const setHaptics = useStore((state) => state.setHaptics);
  const setHideBalance = useStore((state) => state.setHideBalance);
  const setTheme = useStore((state) => state.setTheme);
  const resetDemo = useStore((state) => state.resetDemo);
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const tier = vipTier(wallet.lifetimeWagered);

  const confirmReset = () => {
    haptic('medium');
    Alert.alert(
      'Reset session data?',
      'Clears balance, history, and sign-in for a fresh take.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            resetDemo().catch(() => {});
          },
        },
      ],
    );
  };

  const remaining = tier.next
    ? tier.next.minWagered - wallet.lifetimeWagered
    : 0;
  const activeTierIndex = VIP_TIERS.findIndex(
    (item) => item.name === tier.current.name,
  );

  return (
    <Screen>
      <Text variant="display">Profile</Text>

      <View style={styles.memberCard}>
        <LinearGradient
          colors={[colors.stageSurface, colors.stageBg, colors.stageDeep]}
          locations={[0, 0.5, 1]}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <BrandMark
              size={28}
              color={colors.stageMuted}
              accent={colors.accentBright}
            />
          </View>
          <View style={styles.identityCopy}>
            <View style={styles.nameRow}>
              <Text variant="heading" style={styles.memberName}>
                {session?.displayName ?? 'Player'}
              </Text>
              <View style={styles.vipBadge}>
                <Text variant="micro" style={styles.vipTag}>
                  VIP {tier.current.name}
                </Text>
              </View>
            </View>
            <Text variant="caption" style={styles.heroSub}>
              {session ? maskMobile(session.mobile) : 'Local player'} ·{' '}
              {wallet.roundsPlayed} rounds
            </Text>
          </View>
        </View>

        <View style={styles.vipWrap}>
          <View style={styles.vipHead}>
            <Text variant="caption" style={styles.heroSub}>
              VIP progress
            </Text>
            <Text variant="caption" style={styles.heroGold}>
              {Math.round(tier.progress * 100)}%
            </Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                { width: `${Math.max(4, Math.round(tier.progress * 100))}%` },
              ]}
            />
          </View>
          <View style={styles.tiersRow}>
            {VIP_TIERS.map((item, idx) => {
              const reached = idx <= activeTierIndex;
              return (
                <Text
                  key={item.name}
                  variant="micro"
                  style={[
                    styles.tierStep,
                    reached && styles.tierStepReached,
                  ]}
                >
                  {item.name}
                </Text>
              );
            })}
          </View>
          <Text variant="caption" style={styles.heroSub}>
            {tier.next
              ? `${peso(remaining)} more wagered for ${tier.next.name}`
              : 'Diamond tier reached'}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Preferences" />
        <Card style={styles.settings}>
          <SettingRow
            icon="weather-night"
            title="Dark mode"
            subtitle="Switch to obsidian parlor surfaces"
            value={isDark}
            onChange={(next) => setTheme(next ? 'dark' : 'light')}
            colors={colors}
            styles={styles}
          />
          <SettingRow
            icon="vibrate"
            title="Haptics"
            subtitle="Tactile feedback on spins, flips, and wins"
            value={haptics}
            onChange={setHaptics}
            divider
            colors={colors}
            styles={styles}
          />
          <SettingRow
            icon="eye-off-outline"
            title="Hide balance"
            subtitle="Mask peso balance across lobby and tables"
            value={hideBalance}
            onChange={setHideBalance}
            divider
            colors={colors}
            styles={styles}
          />
        </Card>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="App version, long press to reset session"
        onLongPress={confirmReset}
        delayLongPress={900}
        style={styles.versionWrap}
      >
        <Text variant="caption" style={styles.versionText}>
          18+ · Offline peso arcade · SulitSpin v1.4.2
        </Text>
      </Pressable>
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    muted: { color: colors.muted },
    section: { gap: space.md },
    heroSub: { color: colors.stageMuted, fontVariant: ['tabular-nums'] },
    heroGold: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
      fontVariant: ['tabular-nums'],
    },
    memberCard: {
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      borderTopColor: colors.stageHighlight,
      padding: space.xl,
      gap: space.lg,
      overflow: 'hidden',
      ...elevation('stage', isDark),
    },
    identity: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    avatar: {
      width: 50,
      height: 50,
      borderRadius: radius.md,
      backgroundColor: colors.stageSurface,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    identityCopy: { flex: 1, gap: 3 },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
    },
    memberName: { color: colors.stageText },
    vipBadge: {
      paddingHorizontal: space.sm + 2,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      borderWidth: 1,
      borderColor: colors.accentBorder,
    },
    vipTag: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
    },
    vipWrap: {
      gap: space.sm,
      paddingTop: space.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.stageHairline,
    },
    vipHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    track: {
      height: 7,
      borderRadius: radius.pill,
      backgroundColor: colors.stageSurface,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      backgroundColor: colors.accentBright,
      borderRadius: radius.pill,
    },
    tiersRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 2,
    },
    tierStep: {
      color: colors.stageMuted,
      opacity: 0.5,
    },
    tierStepReached: {
      color: colors.accentBright,
      opacity: 1,
    },
    settings: { paddingVertical: space.xs },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.md,
    },
    settingDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.hairline,
    },
    settingIcon: {
      width: 34,
      height: 34,
      borderRadius: radius.sm,
      backgroundColor: colors.elevated,
      alignItems: 'center',
      justifyContent: 'center',
    },
    settingCopy: { flex: 1, gap: 2 },
    settingTitle: { fontFamily: fonts.ui },
    versionWrap: { alignItems: 'center', paddingVertical: space.md },
    versionText: { color: colors.muted },
  });
