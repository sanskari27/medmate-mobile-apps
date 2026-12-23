import { StyleSheet } from 'react-native';
import type { RenderResult } from '@testing-library/react-native';

/** Gives the next renders a system bar of this height. `jest.restoreAllMocks()` puts it back. */
export function mockBottomInset(bottom: number): void {
  const safeArea = jest.requireMock<{ useSafeAreaInsets: () => object }>(
    'react-native-safe-area-context',
  );
  jest.spyOn(safeArea, 'useSafeAreaInsets').mockReturnValue({ top: 0, right: 0, bottom, left: 0 });
}

/** The bottom padding of the nearest ancestor that sets one. */
export function bottomPadding(node: RenderResult['root']): unknown {
  for (let at: typeof node | null = node.parent; at !== null; at = at.parent) {
    const padding = StyleSheet.flatten(at.props.style)?.paddingBottom;
    if (padding !== undefined) return padding;
  }
  return undefined;
}
