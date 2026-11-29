import 'react-native';

declare module 'react-native' {
  // RN still accepts defaultProps at runtime; typings dropped the static field.
  namespace ScrollView {
    // eslint-disable-next-line no-var -- ambient static merge
    var defaultProps: Record<string, unknown> | undefined;
  }
}
