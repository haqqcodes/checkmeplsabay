import { renderHook } from '@testing-library/react';
import { useGameSocketContext } from '../context/GameSocketContext';
import useSocketMessage from './useSocketMessage';

jest.mock('../context/GameSocketContext', () => ({ useGameSocketContext: jest.fn() }));

describe('useSocketMessage', () => {
  const mockSetOnMessage = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    useGameSocketContext.mockReturnValue({ setOnMessage: mockSetOnMessage });
  });

  it('correctly forwards messages to the provided handler', () => {
    const handler = jest.fn();
    renderHook(() => useSocketMessage(handler));
    
    const stateUpdater = mockSetOnMessage.mock.calls[0][0];
    const registeredListener = stateUpdater(); 
    
    registeredListener({ type: 'test_msg' });
    expect(handler).toHaveBeenCalledWith({ type: 'test_msg' });
  });
});