// src/pages/player-game/hooks/__tests__/usePlayerGame.test.js
import { renderHook, act, waitFor } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import { useGameSocketContext } from '../../../../context/GameSocketContext';
import useSocketMessage from '../../../../hooks/useSocketMessage';
import useHostDisconnect from '../useHostDisconnect';
import usePlayerGame from '../usePlayerGame';
import httpClient from '../../../../api/httpClient';

jest.mock('react-router-dom', () => ({ useNavigate: jest.fn() }));
jest.mock('../../../../context/GameSocketContext', () => ({ useGameSocketContext: jest.fn() }));
jest.mock('../../../../api/httpClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() }
}));
jest.mock('../../../../hooks/useSocketMessage', () => jest.fn());
jest.mock('../useHostDisconnect', () => jest.fn());

describe('usePlayerGame', () => {
  const mockNavigate = jest.fn();
  const mockSend = jest.fn();
  const mockOnHostLeft = jest.fn();
  const mockOnHostJoined = jest.fn();
  let mockSocketCallback;

  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
    httpClient.get.mockResolvedValue({ data: { status: 'active' } });
    useNavigate.mockReturnValue(mockNavigate);
    useGameSocketContext.mockReturnValue({ wsRef: { current: { send: mockSend } } });
    useHostDisconnect.mockReturnValue({ onHostLeft: mockOnHostLeft, onHostJoined: mockOnHostJoined });
    useSocketMessage.mockImplementation((cb) => { mockSocketCallback = cb; });
  });

  function dispatch(msg) { act(() => mockSocketCallback(msg)); }

  it('handles game_started message', () => {
    const { result } = renderHook(() => usePlayerGame('123'));
    dispatch({ type: 'game_started' });
    expect(result.current.gameStatus).toBe('question');
  });

  it('handles question_started message', () => {
    const { result } = renderHook(() => usePlayerGame('123'));
    dispatch({ type: 'question_started', question: { id: 1 }, duration: 30, start_time: 'now' });
    expect(result.current.gameStatus).toBe('question');
    expect(result.current.currentQuestion).toEqual({ id: 1 });
    expect(result.current.duration).toBe(30);
    expect(result.current.startTime).toBe('now');
  });

  it('handles question_ended message with fallbacks', () => {
    const { result } = renderHook(() => usePlayerGame('123'));
    dispatch({ type: 'question_ended', leaderboard: [{ id: 1 }] });
    expect(result.current.gameStatus).toBe('question_ended');
    expect(result.current.leaderboard).toEqual([{ id: 1 }]);
    expect(result.current.breakdown).toEqual({});
    expect(result.current.questionType).toBeNull();
    expect(result.current.answers).toEqual([]);
  });

  it('handles game_ended message and calculates rank/score', () => {
    sessionStorage.setItem('participantId', '99');
    renderHook(() => usePlayerGame('123'));
    
    dispatch({ 
      type: 'game_ended', 
      final_leaderboard: [{ id: 2, score: 50 }, { id: 99, score: 100 }]
    });
    
    expect(mockOnHostJoined).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/game/results/123', {
      state: { rank: 2, score: 100, total: 2 }
    });
  });

  it('handles game_ended safely with missing leaderboard data', () => {
    renderHook(() => usePlayerGame('123'));
    dispatch({ type: 'game_ended' });
    expect(mockNavigate).toHaveBeenCalledWith('/game/results/123', {
      state: { rank: NaN, score: 0, total: undefined }
    });
  });

  it('handles joined_ack message', () => {
    renderHook(() => usePlayerGame('123'));
    dispatch({ type: 'joined_ack' });
    expect(mockSend).toHaveBeenCalledWith(JSON.stringify({ type: 'get_state' }));
  });

  it('handles state_sync message: question_ended', () => {
    const { result } = renderHook(() => usePlayerGame('123'));
    dispatch({ type: 'state_sync', state: { status: 'question_ended' }, question_type: 'poll', answers: [{ id: 1 }] });
    expect(result.current.gameStatus).toBe('question_ended');
    expect(result.current.questionType).toBe('poll');
    expect(result.current.answers).toEqual([{ id: 1 }]);
  });

  it('handles state_sync message: active', () => {
    const { result } = renderHook(() => usePlayerGame('123'));
    dispatch({ type: 'state_sync', state: { status: 'active', time_limit: 15, start_time: '12:00' }, question: { id: 2 } });
    expect(result.current.gameStatus).toBe('question');
    expect(result.current.currentQuestion).toEqual({ id: 2 });
    expect(result.current.duration).toBe(15);
  });

  it('handles state_sync message: waiting and missing state', () => {
    const { result } = renderHook(() => usePlayerGame('123'));
    dispatch({ type: 'state_sync' });
    expect(result.current.gameStatus).toBe('waiting');
    
    dispatch({ type: 'state_sync', state: { status: 'waiting' } });
    expect(result.current.gameStatus).toBe('waiting');
  });

  it('handles host_left, host_joined, and game_closed', () => {
    renderHook(() => usePlayerGame('123'));
    
    dispatch({ type: 'host_left' });
    expect(mockOnHostLeft).toHaveBeenCalled();
    
    dispatch({ type: 'host_joined' });
    expect(mockOnHostJoined).toHaveBeenCalled();

    dispatch({ type: 'game_closed' });
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('useEffect checks game status and kicks if finished', async () => {
    sessionStorage.setItem('wsUrl', 'url');
    httpClient.get.mockResolvedValueOnce({ data: { status: 'finished' } });
    renderHook(() => usePlayerGame('123'));
    
    await waitFor(() => expect(sessionStorage.getItem('wsUrl')).toBeNull());
    expect(mockNavigate).toHaveBeenCalledWith('/join');
  });

  it('useEffect kicks if game fetch fails', async () => {
    httpClient.get.mockRejectedValueOnce(new Error('fail'));
    renderHook(() => usePlayerGame('123'));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/join'));
  });

  it('does nothing if no pin is provided', () => {
    renderHook(() => usePlayerGame(null));
    expect(httpClient.get).not.toHaveBeenCalled();
  });

  it('submits answers cleanly through websocket', () => {
    const { result } = renderHook(() => usePlayerGame('123'));
    act(() => result.current.submitAnswer([1, 2]));
    expect(mockSend).toHaveBeenCalledWith(JSON.stringify({ type: 'answer', answer: [1, 2] }));
  });
});