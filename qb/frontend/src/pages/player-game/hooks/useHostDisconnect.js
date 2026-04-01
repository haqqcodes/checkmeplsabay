import { useState, useEffect } from "react";

export default function useHostDisconnect() {
  const [hostDisconnected, setHostDisconnected] = useState(false);
  const [countdown, setCountdown] = useState(30);

  useEffect(() => {
    if (!hostDisconnected || countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [hostDisconnected, countdown]);

  const onHostLeft = () => { setHostDisconnected(true); setCountdown(30); };
  const onHostJoined = () => setHostDisconnected(false);

  return { hostDisconnected, countdown, onHostLeft, onHostJoined };
}