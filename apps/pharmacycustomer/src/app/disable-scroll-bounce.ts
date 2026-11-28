import { ScrollView } from 'react-native';

ScrollView.defaultProps = {
  ...ScrollView.defaultProps,
  bounces: false,
  alwaysBounceVertical: false,
  alwaysBounceHorizontal: false,
  overScrollMode: 'never',
};
