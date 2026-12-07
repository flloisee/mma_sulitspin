import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../src/hooks';
import { fonts, space } from '../../src/theme';

function TabIcon({
  name,
  focused,
  activeColor,
  inactiveColor,
}: {
  name: ComponentProps<typeof MaterialCommunityIcons>['name'];
  focused: boolean;
  activeColor: string;
  inactiveColor: string;
}) {
  return (
    <MaterialCommunityIcons
      name={name}
      size={20}
      color={focused ? activeColor : inactiveColor}
    />
  );
}

export default function TabsLayout() {
  const { colors, isDark } = useTheme();
  const activeColor = isDark ? colors.accent : colors.accentText;

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          animation: 'none',
          sceneStyle: { backgroundColor: colors.ink },
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.hairline,
            borderTopWidth: 1,
            paddingTop: space.sm,
          },
          tabBarActiveTintColor: activeColor,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: {
            fontFamily: fonts.ui,
            fontSize: 12,
            lineHeight: 16,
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
              />
            ),
          }}
        />
        <Tabs.Screen
          name="games"
          options={{
            title: 'Games',
            tabBarAccessibilityLabel: 'Games tab',
            tabBarIcon: ({ focused }) => (
              <TabIcon
                name={focused ? 'cards-playing' : 'cards-playing-outline'}
                focused={focused}
                activeColor={activeColor}
                inactiveColor={colors.muted}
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
              />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}
