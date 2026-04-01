import { useEffect, useLayoutEffect, useRef } from "react";
import { useGameSocketContext } from "../context/GameSocketContext";

export default function useSocketMessage(onMessage) {
  const { setOnMessage } = useGameSocketContext();
  const onMessageRef = useRef(null);

  useEffect(() => { onMessageRef.current = onMessage; });

  useLayoutEffect(() => {
    setOnMessage(() => (msg) => onMessageRef.current?.(msg));
  }, []);
}