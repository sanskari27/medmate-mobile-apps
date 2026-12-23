import type { BottomTabBarProps, BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import { brand, lightTheme, semantic, spacing } from '@medmate/theme';

import { bottomPadding } from '../../../../../test/insets';

import { HomeTabBar, renderTabIcon, tabIconInk, tabInk, tabTitle } from './HomeTabBar';
import { renderWithStore } from '../../../../../test/render';

describe('HomeTabBar', () => {
  it('uses the route name when a tab has no title', () => {
    expect(tabTitle(undefined, 'Home')).toBe('Home');
    expect(tabTitle('Cart', 'Cart')).toBe('Cart');
  });

  it('paints the accent label white, the chat icon gold, and the selected pill tab green', () => {
    expect(tabInk(lightTheme, true, false)).toBe(semantic.textOnBrand);
    expect(tabInk(lightTheme, true, true)).toBe(semantic.textOnBrand);
    expect(tabInk(lightTheme, false, true)).toBe(lightTheme.semantic.textAccent);
    expect(tabInk(lightTheme, false, false)).toBe(semantic.text);
    expect(tabIconInk(lightTheme, true, false)).toBe(brand.gold);
    expect(tabIconInk(lightTheme, true, true)).toBe(brand.gold);
    expect(tabIconInk(lightTheme, false, true)).toBe(lightTheme.semantic.textAccent);
    expect(tabIconInk(lightTheme, false, false)).toBe(semantic.text);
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

  it('stays above the system bar and keeps its gap without one', () => {
    const bar = {
      state: { key: 'tabs', index: 0, routes: [{ key: 'home', name: 'Home' }] },
      descriptors: { home: { options: {} } },
      navigation: {},
      insets: { top: 0, right: 0, bottom: 0, left: 0 },
    } as unknown as BottomTabBarProps;
    const flat = renderWithStore(<HomeTabBar {...bar} />);
    expect(bottomPadding(flat.getByLabelText('Home, tab, 1 of 1'))).toBe(spacing.xxl);
    flat.unmount();
    const raised = renderWithStore(<HomeTabBar {...bar} insets={{ ...bar.insets, bottom: 48 }} />);
    expect(bottomPadding(raised.getByLabelText('Home, tab, 1 of 1'))).toBe(48);
  });
});
