import { useEffect, useState } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import httpClient from "../../api/httpClient";
import "./PlayerGame.css";

export default function PlayerEndPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { pin } = useParams();
  const { rank, score, total, quizId: stateQuizId } = state ?? {};
  const [quizId, setQuizId] = useState(stateQuizId || null);

  useEffect(() => {
    if (!pin || quizId) return;
    httpClient.get(`/games/${pin}/`).then(res => {
      const fetchedQuizId =
        res?.data?.game?.quiz?.id ??
        res?.data?.game?.quiz ??
        res?.data?.state?.quiz_id ??
        null;
      if (fetchedQuizId) setQuizId(fetchedQuizId);
    }).catch(() => {});
  }, [pin, quizId]);

  return (
    <div className="player-page">
      <div className="player-card player-card--centered">
        <h2 className="player-title">Game Over!</h2>
        {rank && <p className="player-rank">#{rank}</p>}
        {score !== undefined && (
          <p className="player-score">{score} pts · {rank} of {total}</p>
        )}
        <p className="player-muted">Thanks for playing 🎉</p>
        <div className="player-actions">
          {quizId && (
            <button className="player-btn-secondary" onClick={() => navigate(`/games/${pin}/leaderboard`)}>
              View Session Leaderboard
            </button>
          )}
          <button className="player-btn" onClick={() => navigate("/")}>
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}