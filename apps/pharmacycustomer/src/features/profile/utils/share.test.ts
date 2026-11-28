import { Share } from 'react-native';

import { shareText } from './share';

describe('shareText', () => {
  it('shares the message and reports a failure', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction });
    await expect(shareText('hello')).resolves.toBe(true);
    expect(share).toHaveBeenCalledWith({ message: 'hello' });
    share.mockRejectedValue(new Error('unavailable'));
    await expect(shareText('hello')).resolves.toBe(false);
    share.mockRestore();
  });
});
