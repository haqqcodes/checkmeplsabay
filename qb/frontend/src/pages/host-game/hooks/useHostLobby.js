import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { getStoredToken } from "../../../api/httpClient";
import { useGameSocketContext } from "../../../context/GameSocketContext";
import useSocketMessage from "../../../hooks/useSocketMessage";

export default function useHostLobby(pin) {
  const navigate = useNavigate();
  const { wsRef, setWsUrl } = useGameSocketContext();
  const [players, setPlayers] = useState([]);
  const [starting, setStarting] = useState(false);

  function onMessage(msg) {
    if (msg.type === "joined_ack") {
      wsRef.current?.send(JSON.stringify({ type: "get_state" }));
    }
    if (msg.type === "participant_joined") {
      setPlayers(prev => prev.find(p => p.id === msg.participant.id)
        ? prev : [...prev, msg.participant]);
    }
    if (msg.type === "participant_left") {
      setPlayers(prev => prev.filter(p => p.id !== msg.participant_id));
    }
    if (msg.type === "game_started") navigate(`/host/game/${pin}`);
    if (msg.type === "state_sync") {
      setPlayers(msg.participants);
      console.log("state_sync participants:", msg.participants);
    }
  }

  useSocketMessage(onMessage);

  useEffect(() => {
    if (!pin) return;
    const uid = jwtDecode(getStoredToken())?.user_id;
    if (!uid) return;
    setWsUrl(`/ws/host/${pin}/?uid=${uid}`);
  }, [pin]);

  const handleStart = useCallback(() => {
    if (!wsRef.current || players.length === 0) return;
    setStarting(true);
    wsRef.current.send(JSON.stringify({ type: "start_game" }));
  }, [wsRef, players]);

  const handleCancel = useCallback(() => {
    wsRef.current?.send(JSON.stringify({ type: "close_game" }));
    navigate('/dashboard');
  }, [wsRef, navigate]);

  return { players, starting, handleStart, handleCancel };
}