import { createGame, joinGame } from './games';
import httpClient from '../api/httpClient';

jest.mock('../api/httpClient', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn()
  }
}));

describe('games API calls', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('createGame posts correct payload and returns data', async () => {
    httpClient.post.mockResolvedValueOnce({ data: { game_id: 123 } });
    const result = await createGame(10);
    expect(httpClient.post).toHaveBeenCalledWith('/games/create/', { quiz_id: 10 });
    expect(result).toEqual({ game_id: 123 });
  });

  it('joinGame posts correct payload and returns data', async () => {
    httpClient.post.mockResolvedValueOnce({ data: { ws_url: '/ws/123' } });
    const result = await joinGame('482910', 'Hanad');
    expect(httpClient.post).toHaveBeenCalledWith('/games/join/', { pin: '482910', name: 'Hanad' });
    expect(result).toEqual({ ws_url: '/ws/123' });
  });
});