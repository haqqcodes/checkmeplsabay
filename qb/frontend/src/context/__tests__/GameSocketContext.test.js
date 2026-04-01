import { render, act } from '@testing-library/react';
import { GameSocketProvider, useGameSocketContext } from '../GameSocketContext';

function ContextConsumer() {
  const { setWsUrl, setOnMessage } = useGameSocketContext();
  return (
    <div>
      <button onClick={() => setWsUrl('/test-ws')}>Set URL</button>
      <button onClick={() => setOnMessage(() => jest.fn())}>Set Msg</button>
    </div>
  );
}

describe('GameSocketContext', () => {
  let mockWebSocketInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    mockWebSocketInstance = { close: jest.fn() };
    global.WebSocket = jest.fn(() => mockWebSocketInstance);
    sessionStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('connects to websocket when wsUrl is set', () => {
    const { getByText } = render(<GameSocketProvider><ContextConsumer /></GameSocketProvider>);
    act(() => getByText('Set URL').click());
    expect(global.WebSocket).toHaveBeenCalledWith('ws://127.0.0.1:8000/test-ws');
  });

  it('attempts reconnection on close', () => {
    sessionStorage.setItem('wsUrl', '/initial-ws');
    render(<GameSocketProvider><ContextConsumer /></GameSocketProvider>);
    act(() => mockWebSocketInstance.onclose()); 
    act(() => jest.advanceTimersByTime(3000)); 
    expect(global.WebSocket).toHaveBeenCalledTimes(2); 
  });
});