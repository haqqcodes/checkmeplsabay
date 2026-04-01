import { useState } from "react";
import { useLocation } from "react-router-dom";
import LeaderboardComponent from "./EndScreenComponents/LeaderboardComponent";
import EndGameComponent from "./EndScreenComponents/EndGameComponent";
import './EndPage.css';
export default function HostEndPage() {
  const { state } = useLocation();
  const leaderboard = state?.leaderboard ?? [];
  const pin = state?.pin;

  const slides = [
    { id: "leaderboard", component: <LeaderboardComponent leaderboard={leaderboard} /> },
    { id: "end", component: <EndGameComponent /> },
  ];

  const [current, setCurrent] = useState(0);

  return (
    <div className="end-page">
      <div className="slide-content">
        {slides[current].component}
      </div>

      {/* Dot navigation */}
      <div className="slide-dots">
        {slides.map((s, i) => (
          <button
            key={s.id}
            className={`dot ${i === current ? "active" : ""}`}
            onClick={() => setCurrent(i)}
          />
        ))}
      </div>

      {/* Prev / Next */}
      <div className="slide-nav">
        <button
          className="btn btn-ghost"
          onClick={() => setCurrent((c) => c - 1)}
          disabled={current === 0}
        >
          ←
        </button>
        <button
          className="btn btn-ghost"
          onClick={() => setCurrent((c) => c + 1)}
          disabled={current === slides.length - 1}
        >
          →
        </button>
      </div>
    </div>
  );
}