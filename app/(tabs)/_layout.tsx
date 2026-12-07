import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { haptic } from '../../src/haptics';
import { useTheme } from '../../src/hooks';
import { fonts, radius, space } from '../../src/theme';

function TabIcon({
  name,
  focused,
  activeColor,
  inactiveColor,
  pillBg,
}: {
  name: ComponentProps<typeof MaterialCommunityIcons>['name'];
  focused: boolean;
  activeColor: string;
  inactiveColor: string;
  pillBg: string;
}) {
  return (
    <View style={[styles.pill, focused && { backgroundColor: pillBg }]}>
      <MaterialCommunityIcons
        name={name}
        size={21}
        color={focused ? activeColor : inactiveColor}
      />
    </View>
  );
}

export default function TabsLayout() {
  const { colors, isDark } = useTheme();
  const activeColor = isDark ? colors.accentBright : colors.accentText;

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Tabs
        screenListeners={{
          tabPress: () => {
            haptic('selection');
          },
        }}
        screenOptions={{
          headerShown: false,
          animation: 'none',
          sceneStyle: { backgroundColor: colors.ink },
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.hairline,
            borderTopWidth: StyleSheet.hairlineWidth,
            paddingTop: space.xs + 2,
          },
          tabBarActiveTintColor: activeColor,
          tabBarInactiveTintColor: colors.muted,
          tabBarItemStyle: {
            gap: 2,
          },
          tabBarLabelStyle: {
            fontFamily: fonts.ui,
            fontSize: 11,
            lineHeight: 14,
            letterSpacing: 0.15,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Lobby',
            tabBarAccessibilityLabel: 'Lobby tab',
            tabBarIcon: ({ focused }) => (
              <TabIcon
                name={focused ? 'home-variant' : 'home-variant-outline'}
                focused={focused}
                activeColor={activeColor}
                inactiveColor={colors.muted}
                pillBg={colors.accentSoft}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="games"
          options={{
            title: 'Tables',
            tabBarAccessibilityLabel: 'Tables tab',
            tabBarIcon: ({ focused }) => (
              <TabIcon
                name={focused ? 'cards-playing' : 'cards-playing-outline'}
                focused={focused}
                activeColor={activeColor}
                inactiveColor={colors.muted}
                pillBg={colors.accentSoft}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="wallet"
          options={{
            title: 'Wallet',
            tabBarAccessibilityLabel: 'Wallet tab',
            tabBarIcon: ({ focused }) => (
              <TabIcon
                name={focused ? 'wallet' : 'wallet-outline'}
                focused={focused}
                activeColor={activeColor}
                inactiveColor={colors.muted}
                pillBg={colors.accentSoft}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarAccessibilityLabel: 'Profile tab',
            tabBarIcon: ({ focused }) => (
              <TabIcon
                name={focused ? 'account-circle' : 'account-circle-outline'}
                focused={focused}
                activeColor={activeColor}
                inactiveColor={colors.muted}
                pillBg={colors.accentSoft}
              />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 46,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
