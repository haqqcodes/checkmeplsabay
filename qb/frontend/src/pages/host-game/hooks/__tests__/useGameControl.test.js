import { renderHook, act, waitFor } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import httpClient from '../../../../api/httpClient';
import { useGameSocketContext } from '../../../../context/GameSocketContext';
import { getStoredToken } from '../../../../api/httpClient';
import useGameControl from '../useGameControl';

jest.mock('react-router-dom', () => ({ useNavigate: jest.fn() }));
jest.mock('jwt-decode', () => ({ jwtDecode: jest.fn() }));
jest.mock('../../../../api/httpClient', () => ({
  __esModule: true,
  default: { get: jest.fn() },
  getStoredToken: jest.fn()
}));
jest.mock('../../../../context/GameSocketContext', () => ({ useGameSocketContext: jest.fn() }));

describe('useGameControl', () => {
  const mockNavigate = jest.fn();
  const mockSend = jest.fn();
  const mockSetWsUrl = jest.fn();
  let mockSocketCallback;

  beforeEach(() => {
    jest.clearAllMocks();
    useNavigate.mockReturnValue(mockNavigate);
    getStoredToken.mockReturnValue('mock-token');
    jwtDecode.mockReturnValue({ user_id: 42 });
    httpClient.get.mockResolvedValue({ data: { status: 'active' } });
    
    useGameSocketContext.mockReturnValue({ 
      wsRef: { current: { send: mockSend } }, 
      setWsUrl: mockSetWsUrl, 
      setOnMessage: (fn) => { mockSocketCallback = fn(); } 
    });
  });

  function dispatch(msg) { act(() => mockSocketCallback?.(msg)); }

  it('redirects to dashboard if game is finished or API fails', async () => {
    httpClient.get.mockResolvedValueOnce({ data: { status: 'finished' } });
    renderHook(() => useGameControl('123'));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/dashboard'));

    httpClient.get.mockRejectedValueOnce(new Error('Network error'));
    renderHook(() => useGameControl('123'));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/dashboard'));
  });

  it('does nothing if pin or hostId is missing', () => {
    jwtDecode.mockReturnValueOnce({});
    renderHook(() => useGameControl('123'));
    expect(mockSetWsUrl).not.toHaveBeenCalled();

    renderHook(() => useGameControl(null));
    expect(mockSetWsUrl).not.toHaveBeenCalled();
  });

  it('handles joined_ack', () => {
    renderHook(() => useGameControl('123'));
    dispatch({ type: 'joined_ack' });
    expect(mockSend).toHaveBeenCalledWith(JSON.stringify({ type: 'get_state' }));
  });

  it('handles state_sync: question_ended', () => {
    const { result } = renderHook(() => useGameControl('123'));
    dispatch({
      type: 'state_sync',
      participants: [{ id: 1 }],
      state: { status: 'question_ended' },
      leaderboard: [{ rank: 1 }],
      result_breakdown: { A: 1 },
      question_type: 'mcq',
      answers: [{ id: 1 }]
    });
    
    expect(result.current.gamePhase).toBe('question_ended');
    expect(result.current.leaderboard).toEqual([{ rank: 1 }]);
    expect(result.current.breakdown).toEqual({ A: 1 });
    expect(result.current.questionType).toBe('mcq');
    expect(result.current.answers).toEqual([{ id: 1 }]);
    expect(result.current.totalPlayers).toBe(1);
    expect(result.current.shouldAutoEnd).toBe(false);
  });

  it('handles state_sync: active', () => {
    const { result } = renderHook(() => useGameControl('123'));
    dispatch({
      type: 'state_sync',
      state: { status: 'active', current_question_index: 2, total_questions: 5, time_limit: 30, start_time: '12:00' },
      question: { id: 10 }
    });
    
    expect(result.current.gamePhase).toBe('question_active');
    expect(result.current.question).toEqual({ id: 10 });
    expect(result.current.questionIndex).toBe(2);
    expect(result.current.totalQuestions).toBe(5);
    expect(result.current.duration).toBe(30);
    expect(result.current.startTime).toBe('12:00');
    expect(result.current.shouldAutoEnd).toBe(false);
  });

  it('handles state_sync: waiting', () => {
    const { result } = renderHook(() => useGameControl('123'));
    dispatch({
      type: 'state_sync',
      state: { status: 'waiting' }
    });
    
    expect(result.current.gamePhase).toBe('waiting');
  });

  it('handles question_started', () => {
    const { result } = renderHook(() => useGameControl('123'));
    dispatch({ 
      type: 'question_started', 
      question: { id: 1 }, 
      question_index: 1, 
      total_questions: 5, 
      duration: 20,
      start_time: '12:00',
      player_count: 3 
    });
    
    expect(result.current.gamePhase).toBe('question_active');
    expect(result.current.questionIndex).toBe(1);
    expect(result.current.totalPlayers).toBe(3);
    expect(result.current.answeredCount).toBe(0);
    expect(result.current.shouldAutoEnd).toBe(true);
  });

  it('handles answer_count_update and player_count_update', () => {
    const { result } = renderHook(() => useGameControl('123'));
    dispatch({ type: 'answer_count_update', answered: 2, total: 4 });
    expect(result.current.answeredCount).toBe(2);
    expect(result.current.totalPlayers).toBe(4);

    dispatch({ type: 'player_count_update', count: 5 });
    expect(result.current.totalPlayers).toBe(5);
  });

  it('handles question_ended', () => {
    const { result } = renderHook(() => useGameControl('123'));
    dispatch({ 
      type: 'question_ended',
      leaderboard: [],
      result_breakdown: {},
      question_type: 'poll',
      answers: []
    });
    expect(result.current.gamePhase).toBe('question_ended');
    expect(result.current.questionType).toBe('poll');
    expect(result.current.shouldAutoEnd).toBe(false);
  });

  it('handles game_ended', () => {
    renderHook(() => useGameControl('123'));
    dispatch({ type: 'game_ended', final_leaderboard: [] });
    expect(mockNavigate).toHaveBeenCalledWith('/host/results/123', {
      state: { leaderboard: [], pin: '123' }
    });
  });

  it('provides working sendEvent utility', () => {
    const { result } = renderHook(() => useGameControl('123'));
    act(() => result.current.sendEvent('next_question'));
    expect(mockSend).toHaveBeenCalledWith(JSON.stringify({ type: 'next_question' }));
  });
});