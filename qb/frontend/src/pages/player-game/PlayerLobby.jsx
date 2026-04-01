import { useNavigate, useLocation } from "react-router-dom";
import usePlayerLobby from "./hooks/usePlayerLobby";
import "./lobby.css";

export default function PlayerLobby() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const wsUrl = state?.wsUrl ?? sessionStorage.getItem('wsUrl');
  const pin = state?.pin ?? sessionStorage.getItem('pin');
  const { players, joinNotification } = usePlayerLobby(pin, wsUrl);

  return (
    <div className="lobby-page">
      <div className="lobby-container">
        <div className="lobby-waiting-section">
          <div className="player-spinner" />
          <p className="lobby-waiting-title">Waiting for host to start<span className="lobby-dots" /></p>
          <p className="lobby-waiting-sub">
            {players.length} {players.length === 1 ? "player" : "players"} in lobby
          </p>
          <button className="player-btn-secondary" onClick={() => {
            sessionStorage.clear();
            navigate('/');
          }}>
            Leave Lobby
          </button>
        </div>
        {joinNotification && (
          <div className="lobby-join-toast">🎉 {joinNotification}</div>
        )}
      </div>
    </div>
  );
}