import { renderHook, act } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import { useGameSocketContext } from '../../../../context/GameSocketContext';
import useSocketMessage from '../../../../hooks/useSocketMessage';
import useHostDisconnect from '../useHostDisconnect';
import usePlayerLobby from '../usePlayerLobby';

jest.mock('react-router-dom', () => ({ useNavigate: jest.fn() }));
jest.mock('../../../../context/GameSocketContext', () => ({ useGameSocketContext: jest.fn() }));
jest.mock('../../../../hooks/useSocketMessage', () => jest.fn());
jest.mock('../useHostDisconnect', () => jest.fn());

describe('usePlayerLobby', () => {
  const mockNavigate = jest.fn();
  const mockSend = jest.fn();
  const mockOnHostLeft = jest.fn();
  const mockOnHostJoined = jest.fn();
  let mockSocketCallback;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    useNavigate.mockReturnValue(mockNavigate);
    useGameSocketContext.mockReturnValue({ wsRef: { current: { send: mockSend } }, setWsUrl: jest.fn() });
    useHostDisconnect.mockReturnValue({ onHostLeft: mockOnHostLeft, onHostJoined: mockOnHostJoined });
    useSocketMessage.mockImplementation((cb) => { mockSocketCallback = cb; });
  });

  afterEach(() => jest.useRealTimers());
  function dispatch(msg) { act(() => mockSocketCallback(msg)); }

  it('adds new participants and shows notification', () => {
    const { result } = renderHook(() => usePlayerLobby('123', '/ws'));
    
    dispatch({ type: 'participant_joined', participant: { id: 1, display_name: 'Hanad' } });
    expect(result.current.players).toEqual([{ id: 1, display_name: 'Hanad' }]);
    expect(result.current.joinNotification).toBe('Hanad joined!');

    dispatch({ type: 'participant_joined', participant: { id: 1, display_name: 'Hanad' } });
    expect(result.current.players.length).toBe(1);

    act(() => { jest.advanceTimersByTime(3000); });
    expect(result.current.joinNotification).toBeNull();
  });

  it('removes leaving participants', () => {
    const { result } = renderHook(() => usePlayerLobby('123', '/ws'));
    dispatch({ type: 'state_sync', participants: [{ id: 1 }, { id: 2 }] });
    dispatch({ type: 'participant_left', participant_id: 1 });
    expect(result.current.players).toEqual([{ id: 2 }]);
  });

  it('handles all other websocket messages correctly', () => {
    renderHook(() => usePlayerLobby('123', '/ws'));
    
    dispatch({ type: 'joined_ack' });
    expect(mockSend).toHaveBeenCalledWith(JSON.stringify({ type: 'get_state' }));

    dispatch({ type: 'game_started' });
    expect(mockNavigate).toHaveBeenCalledWith('/game/123');

    dispatch({ type: 'game_ended' });
    expect(mockNavigate).toHaveBeenCalledWith('/');

    dispatch({ type: 'host_left' });
    expect(mockOnHostLeft).toHaveBeenCalled();

    dispatch({ type: 'host_joined' });
    expect(mockOnHostJoined).toHaveBeenCalled();

    dispatch({ type: 'game_closed' });
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });
});