import { Icon, Text, useTheme } from '@medmate/base-components';
import { spacing, type Theme } from '@medmate/theme';
import type { BottomTabBarProps, BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import { CommonActions } from '@react-navigation/native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { dosageTitle } from '../../../home/utils/copy';
import { useHomeTabBarStyles } from './HomeTabBar.styles';

const accentRoute = 'Chat';
const tabIconSize = 20;

export const tabControlCount = 4;

export function controlPlace(name: string): number {
  if (name === 'Home') return 1;
  if (name === 'Cart') return 2;
  if (name === 'Chat') return 4;
  return 3;
}

export function openDosage(navigation: {
  getParent: () => { dispatch: (action: unknown) => void } | undefined;
}): void {
  const parent = navigation.getParent();
  if (!parent) return;
  parent.dispatch(CommonActions.navigate({ name: 'Dosage' }));
}

export function tabTitle(title: string | undefined, name: string): string {
  if (title === undefined) return name;
  return title;
}

export function tabInk({ semantic }: Theme, accent: boolean, focused: boolean): string {
  if (accent) return semantic.textOnBrand;
  return focused ? semantic.textAccent : semantic.text;
}

export function tabIconInk(theme: Theme, accent: boolean, focused: boolean): string {
  if (accent) return theme.brand.gold;
  return tabInk(theme, accent, focused);
}

export function renderTabIcon(
  icon: BottomTabNavigationOptions['tabBarIcon'],
  focused: boolean,
  color: string,
): ReactNode {
  if (icon === undefined) return null;
  return icon({ focused, color, size: tabIconSize });
}

type TabRoute = BottomTabBarProps['state']['routes'][number];

function openTab(
  navigation: BottomTabBarProps['navigation'],
  navigatorKey: string,
  route: TabRoute,
  focused: boolean,
): void {
  navigation.emit({
    type: 'tabPress',
    target: route.key,
    canPreventDefault: true,
    data: {
      behavior: {
        scrollToTop: focused,
        popToTop: focused,
      },
    },
  });
  navigation.dispatch({
    ...CommonActions.navigate(route.name, route.params),
    target: navigatorKey,
  });
}

type TabControlProps = {
  route: TabRoute;
  focused: boolean;
  accent: boolean;
  options: BottomTabNavigationOptions;
  onPress: () => void;
};

function TabControl({ route, focused, accent, options, onPress }: TabControlProps) {
  const styles = useHomeTabBarStyles();
  const theme = useTheme();
  const label = tabTitle(options.title, route.name);
  const color = tabInk(theme, accent, focused);
  const icon = renderTabIcon(options.tabBarIcon, focused, tabIconInk(theme, accent, focused));
  const labelNode = (
    <Text variant="serviceTabLabel" color={color} numberOfLines={1}>
      {label}
    </Text>
  );

  if (accent) {
    return (
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel={`${label}, tab, ${controlPlace(route.name)} of ${tabControlCount}`}
        accessibilityState={{ selected: focused }}
        onPress={onPress}
        style={styles.chat}
      >
        {icon}
        {labelNode}
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={`${label}, tab, ${controlPlace(route.name)} of ${tabControlCount}`}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      style={styles.slot}
    >
      <View style={[styles.face, focused ? styles.faceSelected : null]}>
        {icon}
        {labelNode}
      </View>
    </Pressable>
  );
}

export function HomeTabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const styles = useHomeTabBarStyles();
  const { semantic } = useTheme();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.xxl) }]}>
      <View style={styles.pill}>
        {state.routes.map((route, index) => {
          if (route.name === accentRoute) return null;
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          return (
            <TabControl
              key={route.key}
              route={route}
              focused={focused}
              accent={false}
              options={options}
              onPress={() => openTab(navigation, state.key, route, focused)}
            />
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={dosageTitle}
          onPress={() => openDosage(navigation)}
          style={styles.slot}
        >
          <View style={styles.face}>
            <Icon name="pill" size={tabIconSize} color={semantic.text} />
            <Text variant="serviceTabLabel" color={semantic.text} numberOfLines={1}>
              {dosageTitle}
            </Text>
          </View>
        </Pressable>
      </View>
      {state.routes.map((route, index) => {
        if (route.name !== accentRoute) return null;
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        return (
          <TabControl
            key={route.key}
            route={route}
            focused={focused}
            accent
            options={options}
            onPress={() => openTab(navigation, state.key, route, focused)}
          />
        );
      })}
    </View>
  );
}
