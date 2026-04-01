import { createContext, useContext, useState, useEffect, useRef } from 'react';

const GameSocketContext = createContext(null);

export function GameSocketProvider({ children }) {
  const [wsUrl, setWsUrl] = useState(() => sessionStorage.getItem('wsUrl') || null);
  const [onMessage, setOnMessage] = useState(null);
  const wsRef = useRef(null);
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!wsUrl) return;

    let reconnectTimeout;
    let cancelled = false;
    let intentionallyClosed = false;

    function connect() {
      const ws = new WebSocket(`ws://127.0.0.1:8000${wsUrl}`);;
    
      ws.onmessage = (e) => {
        const data = JSON.parse(e.data);

        if (data.type === "game_ended") {
          intentionallyClosed = true;
        }

        onMessageRef.current?.(data);
      };

      ws.onclose = () => {
        if (!cancelled && !intentionallyClosed) reconnectTimeout = setTimeout(connect, 3000);
      };
      wsRef.current = ws;
    }

    connect();

    return () => {
      cancelled = true;
      intentionallyClosed = true;
      clearTimeout(reconnectTimeout);
      wsRef.current?.close();
    };
  }, [wsUrl]);

  return (
    <GameSocketContext.Provider value={{ wsRef, setWsUrl, setOnMessage }}>
      {children}
    </GameSocketContext.Provider>
  );
}

export function useGameSocketContext() {
  return useContext(GameSocketContext);
} 