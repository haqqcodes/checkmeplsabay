import { useParams, useNavigate } from "react-router-dom";
import { useGameSocketContext } from "../../context/GameSocketContext";
import useHostLobby from "./hooks/useHostLobby";
import './lobby.css';

export default function HostLobby() {
  const { pin } = useParams();
  const navigate = useNavigate();
  const { wsRef } = useGameSocketContext();
  const { players, starting, handleStart, handleCancel} = useHostLobby(pin);

  return (
    <div className="lobby-page">
      <div className="lobby-container">
        <div className="lobby-header">
          <p className="lobby-label">GAME PIN</p>
          <h1 className="lobby-pin">{pin}</h1>
          <p className="lobby-subtitle">Share this with your students</p>
        </div>
        <div className="lobby-divider" />
        <div className="lobby-count-row">
          <span className="lobby-count-number">{players.length}</span>
          <span className="lobby-count-label">
            {players.length === 1 ? "player joined" : "players joined"}
          </span>
        </div>
        <div className="lobby-player-grid">
          {players.length === 0 ? (
            <p className="lobby-waiting">Waiting for players to join...</p>
          ) : (
            players.map((p, i) => (
              <div key={p.id} className="lobby-player-chip" style={{ animationDelay: `${i * 0.05}s` }}>
                <span className="lobby-avatar">{p.display_name?.[0]?.toUpperCase() ?? "?"}</span>
                <span className="lobby-player-name">{p.display_name}</span>
              </div>
            ))
          )}
        </div>
        <button className="lobby-start-btn" onClick={handleStart} disabled={players.length === 0 || starting}>
          {starting ? "Starting..." : "Start Game"}
        </button>
        <button className="lobby-close-btn" onClick={handleCancel}>
          Cancel Game
        </button>
        {players.length === 0 && <p className="lobby-hint">You need at least 1 player to start</p>}
      </div>
    </div>
  );
}