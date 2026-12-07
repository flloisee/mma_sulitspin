import { useMemo } from 'react';
import { Alert, Pressable, StyleSheet, Switch, View } from 'react-native';
import { BrandMark } from '../../src/components/BrandMark';
import { Card, Screen, SectionHeader, Text } from '../../src/components/ui';
import { maskMobile, peso } from '../../src/format';
import { haptic } from '../../src/haptics';
import { useTheme } from '../../src/hooks';
import { useStore } from '../../src/store';
import { fonts, radius, space, type ThemeColors } from '../../src/theme';
import { vipTier } from '../../src/vip';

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
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const tier = vipTier(wallet.lifetimeWagered);

  const confirmReset = () => {
    haptic('light');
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

  return (
    <Screen>
      <Text variant="display">Profile</Text>

      <View style={styles.memberCard}>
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
              <Text variant="caption" style={styles.vipTag}>
                VIP {tier.current.name}
              </Text>
            </View>
            <Text variant="caption" style={styles.heroSub}>
              {session ? maskMobile(session.mobile) : 'Local player'}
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
                { width: `${Math.round(tier.progress * 100)}%` },
              ]}
            />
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
          <View style={styles.settingRow}>
            <View style={styles.settingCopy}>
              <Text variant="body">Dark mode</Text>
              <Text variant="caption" style={styles.muted}>
                Switch to obsidian parlor surfaces
              </Text>
            </View>
            <Switch
              accessibilityLabel="Dark mode"
              value={isDark}
              onValueChange={(next) => {
                haptic('selection');
                setTheme(next ? 'dark' : 'light');
              }}
              trackColor={{ false: colors.recessed, true: colors.accent }}
              thumbColor={colors.surface}
            />
          </View>
          <View style={[styles.settingRow, styles.settingDivider]}>
            <View style={styles.settingCopy}>
              <Text variant="body">Haptics</Text>
              <Text variant="caption" style={styles.muted}>
                Tactile feedback on spins, flips, and wins
              </Text>
            </View>
            <Switch
              accessibilityLabel="Haptics"
              value={haptics}
              onValueChange={setHaptics}
              trackColor={{ false: colors.recessed, true: colors.accent }}
              thumbColor={colors.surface}
            />
          </View>
          <View style={[styles.settingRow, styles.settingDivider]}>
            <View style={styles.settingCopy}>
              <Text variant="body">Hide balance</Text>
              <Text variant="caption" style={styles.muted}>
                Mask peso balance across lobby and tables
              </Text>
            </View>
            <Switch
              accessibilityLabel="Hide balance"
              value={hideBalance}
              onValueChange={setHideBalance}
              trackColor={{ false: colors.recessed, true: colors.accent }}
              thumbColor={colors.surface}
            />
          </View>
        </Card>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="App version"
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

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    muted: { color: colors.muted },
    section: { gap: space.md },
    heroSub: { color: colors.stageMuted },
    heroGold: {
      color: colors.accentBright,
      fontFamily: fonts.ui,
      fontVariant: ['tabular-nums'],
    },
    memberCard: {
      backgroundColor: colors.stageBg,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      padding: space.xl,
      gap: space.lg,
    },
    identity: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: radius.md,
      backgroundColor: colors.stageSurface,
      borderWidth: 1,
      borderColor: colors.stageHairline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    identityCopy: { flex: 1, gap: space.xs },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
    },
    memberName: { color: colors.stageText },
    vipTag: {
      color: colors.accentBright,
      fontFamily: fonts.uiBold,
    },
    vipWrap: {
      gap: space.sm,
      paddingTop: space.md,
      borderTopWidth: 1,
      borderTopColor: colors.stageHairline,
    },
    vipHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    track: {
      height: 6,
      borderRadius: radius.pill,
      backgroundColor: colors.stageSurface,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      backgroundColor: colors.accent,
      borderRadius: radius.pill,
    },
    settings: { paddingVertical: space.xs },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.md,
    },
    settingDivider: {
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
    },
    settingCopy: { flex: 1, gap: space.xs },
    versionWrap: { alignItems: 'center', paddingVertical: space.md },
    versionText: { color: colors.muted },
  });
