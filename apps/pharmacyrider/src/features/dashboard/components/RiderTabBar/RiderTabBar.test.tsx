import type { BottomTabBarProps, BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import { CommonActions } from '@react-navigation/native';
import { brand, semantic } from '@medmate/theme';

import { openTab, renderTabIcon, tabInk, tabLabel } from './RiderTabBar';

describe('RiderTabBar', () => {
  it('uses the route name when a tab has no title', () => {
    expect(tabLabel(undefined, 'Home')).toBe('Home');
    expect(tabLabel('Orders', 'Orders')).toBe('Orders');
  });

  it('paints the selected tab green', () => {
    expect(tabInk(true)).toBe(brand.green);
    expect(tabInk(false)).toBe(semantic.text);
  });

  it('skips a tab that has no icon', () => {
    expect(renderTabIcon(undefined, true, brand.forest)).toBeNull();
    const icon = jest.fn<
      ReturnType<NonNullable<BottomTabNavigationOptions['tabBarIcon']>>,
      Parameters<NonNullable<BottomTabNavigationOptions['tabBarIcon']>>
    >(() => null);
    expect(renderTabIcon(icon, false, semantic.text)).toBeNull();
    expect(icon).toHaveBeenCalledWith({ focused: false, color: semantic.text, size: 20 });
  });

  it('stays on the current tab when the press is cancelled', () => {
    const dispatch = jest.fn();
    const route = { key: 'Home-1', name: 'Home' } as BottomTabBarProps['state']['routes'][number];
    const blocked = {
      emit: jest.fn(() => ({ defaultPrevented: true })),
      dispatch,
    } as unknown as BottomTabBarProps['navigation'];
    openTab(blocked, 'tabs', route);
    expect(dispatch).not.toHaveBeenCalled();

    const allowed = {
      emit: jest.fn(() => ({ defaultPrevented: false })),
      dispatch,
    } as unknown as BottomTabBarProps['navigation'];
    openTab(allowed, 'tabs', route);
    expect(dispatch).toHaveBeenCalledWith({
      ...CommonActions.navigate(route.name, route.params),
      target: 'tabs',
    });
  });
});
