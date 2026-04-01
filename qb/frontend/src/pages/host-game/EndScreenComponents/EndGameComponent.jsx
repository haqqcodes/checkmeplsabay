import { useNavigate } from "react-router-dom";

export default function EndGameComponent({ }) {
  const navigate = useNavigate();

  return (
    <div className="end-game">
      <h2 className="slide-title">Game Over</h2>
      <p className="end-subtitle">Thanks for playing!</p>
      <button className="btn btn-primary" onClick={() => navigate("/dashboard")}>
        Back to Dashboard
      </button>
    </div>
  );
}