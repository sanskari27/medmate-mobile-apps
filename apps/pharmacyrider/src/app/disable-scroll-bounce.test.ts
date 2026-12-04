import { ScrollView } from 'react-native';

import './disable-scroll-bounce';

describe('disable-scroll-bounce', () => {
  it('turns off ScrollView bounce defaults', () => {
    expect(ScrollView.defaultProps).toMatchObject({
      bounces: false,
      alwaysBounceVertical: false,
      alwaysBounceHorizontal: false,
      overScrollMode: 'never',
    });
  });
});
