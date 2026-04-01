import { renderHook, act } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { useGameSocketContext } from '../../../../context/GameSocketContext';
import useSocketMessage from '../../../../hooks/useSocketMessage';
import { getStoredToken } from '../../../../api/httpClient';
import useHostLobby from '../useHostLobby';

jest.mock('react-router-dom', () => ({ useNavigate: jest.fn() }));
jest.mock('jwt-decode', () => ({ jwtDecode: jest.fn() }));
jest.mock('../../../../context/GameSocketContext', () => ({ useGameSocketContext: jest.fn() }));
jest.mock('../../../../hooks/useSocketMessage', () => jest.fn());
jest.mock('../../../../api/httpClient', () => ({ getStoredToken: jest.fn() }));

describe('useHostLobby', () => {
  const mockNavigate = jest.fn();
  const mockSend = jest.fn();
  const mockSetWsUrl = jest.fn();
  let mockSocketCallback;

  beforeEach(() => {
    jest.clearAllMocks();
    useNavigate.mockReturnValue(mockNavigate);
    useGameSocketContext.mockReturnValue({ wsRef: { current: { send: mockSend } }, setWsUrl: mockSetWsUrl });
    useSocketMessage.mockImplementation((cb) => { mockSocketCallback = cb; });
    getStoredToken.mockReturnValue('mock-token');
    jwtDecode.mockReturnValue({ user_id: 99 });
  });

  function dispatch(msg) { act(() => mockSocketCallback(msg)); }

  it('sets ws URL correctly on mount', () => {
    renderHook(() => useHostLobby('123'));
    expect(mockSetWsUrl).toHaveBeenCalledWith('/ws/host/123/?uid=99');
  });

  it('does not set ws URL if pin or uid is missing', () => {
    jwtDecode.mockReturnValueOnce({}); // Missing user_id
    renderHook(() => useHostLobby('123'));
    expect(mockSetWsUrl).not.toHaveBeenCalled();

    jest.clearAllMocks();
    renderHook(() => useHostLobby(null)); // Missing pin
    expect(mockSetWsUrl).not.toHaveBeenCalled();
  });

  it('handles joined_ack message', () => {
    renderHook(() => useHostLobby('123'));
    dispatch({ type: 'joined_ack' });
    expect(mockSend).toHaveBeenCalledWith(JSON.stringify({ type: 'get_state' }));
  });

  it('handles participant joined and left messages safely', () => {
    const { result } = renderHook(() => useHostLobby('123'));
    dispatch({ type: 'participant_joined', participant: { id: 1, display_name: 'P1' } });
    expect(result.current.players).toEqual([{ id: 1, display_name: 'P1' }]);

    // Avoid adding duplicates
    dispatch({ type: 'participant_joined', participant: { id: 1, display_name: 'P1' } });
    expect(result.current.players.length).toBe(1);
    
    dispatch({ type: 'participant_left', participant_id: 1 });
    expect(result.current.players).toEqual([]);
  });

  it('handles game_started message', () => {
    renderHook(() => useHostLobby('123'));
    dispatch({ type: 'game_started' });
    expect(mockNavigate).toHaveBeenCalledWith('/host/game/123');
  });

  it('handles state_sync message', () => {
    const { result } = renderHook(() => useHostLobby('123'));
    dispatch({ type: 'state_sync', participants: [{ id: 2 }] });
    expect(result.current.players).toEqual([{ id: 2 }]);
  });

  it('triggers start game socket event and updates starting state', () => {
    const { result } = renderHook(() => useHostLobby('123'));
    
    // Cannot start without players
    act(() => result.current.handleStart());
    expect(mockSend).not.toHaveBeenCalledWith(JSON.stringify({ type: 'start_game' }));

    dispatch({ type: 'participant_joined', participant: { id: 1 } }); 
    act(() => result.current.handleStart());
    
    expect(result.current.starting).toBe(true);
    expect(mockSend).toHaveBeenCalledWith(JSON.stringify({ type: 'start_game' }));
  });

  it('triggers cancel game and navigates to dashboard', () => {
    const { result } = renderHook(() => useHostLobby('123'));
    act(() => result.current.handleCancel());
    expect(mockSend).toHaveBeenCalledWith(JSON.stringify({ type: 'close_game' }));
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
  });
});