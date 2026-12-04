import { Text } from '@medmate/base-components';
import { brand, semantic, spacing } from '@medmate/theme';
import type { BottomTabBarProps, BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import { CommonActions } from '@react-navigation/native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { riderTabCount } from '../../utils/copy';
import { riderTabBarStyles as styles } from './RiderTabBar.styles';

const tabIconSize = 20;

export function tabLabel(title: string | undefined, name: string): string {
  if (title === undefined) return name;
  return title;
}

export function tabInk(focused: boolean): string {
  if (focused) return brand.green;
  return semantic.text;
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

export function openTab(
  navigation: BottomTabBarProps['navigation'],
  navigatorKey: string,
  route: TabRoute,
): void {
  const event = navigation.emit({
    type: 'tabPress',
    target: route.key,
    canPreventDefault: true,
  });
  if (event.defaultPrevented) return;
  navigation.dispatch({
    ...CommonActions.navigate(route.name, route.params),
    target: navigatorKey,
  });
}

export function RiderTabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
      <View style={styles.pill}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label = tabLabel(options.title, route.name);
          const color = tabInk(focused);
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={`${label}, tab, ${index + 1} of ${riderTabCount}`}
              accessibilityState={{ selected: focused }}
              onPress={() => openTab(navigation, state.key, route)}
              style={styles.slot}
            >
              <View style={[styles.face, focused ? styles.faceSelected : null]}>
                {renderTabIcon(options.tabBarIcon, focused, color)}
                <Text variant="serviceTabLabel" color={color} numberOfLines={1}>
                  {label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
