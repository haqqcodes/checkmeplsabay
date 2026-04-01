import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useGameSocketContext } from "../../../context/GameSocketContext";
import useSocketMessage from "../../../hooks/useSocketMessage";
import useHostDisconnect from "./useHostDisconnect";

export default function usePlayerLobby(pin, wsUrl) {
  const navigate = useNavigate();
  const { wsRef, setWsUrl } = useGameSocketContext();
  const [players, setPlayers] = useState([]);
  const [joinNotification, setJoinNotification] = useState(null);
  const { hostDisconnected, countdown, onHostLeft, onHostJoined } = useHostDisconnect();

  function showJoinNotification(name) {
    setJoinNotification(`${name} joined!`);
    setTimeout(() => setJoinNotification(null), 3000);
  }

  function onMessage(msg) {
    if (msg.type === "joined_ack") {
      wsRef.current?.send(JSON.stringify({ type: "get_state" }));
    }
    if (msg.type === "participant_joined") {
      setPlayers(prev => {
        if (prev.find(p => p.id === msg.participant.id)) return prev;
        showJoinNotification(msg.participant.display_name);
        return [...prev, msg.participant];
      });
    }
    if (msg.type === "participant_left") {
      setPlayers(prev => prev.filter(p => p.id !== msg.participant_id));
    }
    if (msg.type === "game_started") navigate(`/game/${pin}`);
    if (msg.type === "game_ended") { sessionStorage.clear(); navigate('/'); }
    if (msg.type === "state_sync") setPlayers(msg.participants);
    if (msg.type === "host_left") onHostLeft();
    if (msg.type === "host_joined") onHostJoined();
    if (msg.type === "game_closed") { sessionStorage.clear(); navigate('/'); }
  }

  useSocketMessage(onMessage);

  useEffect(() => {
    setWsUrl(wsUrl);
  }, []);

  return { players, joinNotification, hostDisconnected, countdown };
}