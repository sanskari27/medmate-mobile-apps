import { ApiError } from '../api/problem';
import { readRiderFix } from './current-pin';
import { createLocationApi } from './location.api';
import { shareRiderFix } from './share-fix';

jest.mock('./current-pin', () => ({
  readRiderFix: jest.fn(),
}));

jest.mock('./location.api', () => ({
  createLocationApi: jest.fn(),
}));

const read = jest.mocked(readRiderFix);
const api = jest.mocked(createLocationApi);

describe('shareRiderFix', () => {
  beforeEach(() => {
    read.mockReset();
    api.mockReset();
  });

  it('does nothing without a token or a fix', async () => {
    await shareRiderFix('');
    expect(read).not.toHaveBeenCalled();
    read.mockResolvedValue(null);
    await shareRiderFix('token');
    expect(api).not.toHaveBeenCalled();
  });

  it('posts a fix and ignores a refusal or a network failure', async () => {
    const post = jest.fn(async () => 10);
    api.mockReturnValue({ post });
    read.mockResolvedValue({ latitude: 12.9, longitude: 77.6 });
    await shareRiderFix('token');
    expect(post).toHaveBeenCalledWith('token', { latitude: 12.9, longitude: 77.6 });

    post.mockRejectedValueOnce(new ApiError(429, 'Too many requests', 'too soon'));
    await shareRiderFix('token');
    post.mockRejectedValueOnce(new Error('down'));
    await shareRiderFix('token');
  });
});
