import "../EndPage.css"

export default function LeaderboardComponent({ leaderboard }) {
  return (
    <div className="leaderboard">
      <h2 className="slide-title">Leaderboard</h2>
      <div className="leaderboard-list">
        {leaderboard.map((p, i) => (
          <div key={p.id} className="leaderboard-row">
            <span className="leaderboard-rank">#{i + 1}</span>
            <span className="leaderboard-name">{p.display_name}</span>
            <span className="leaderboard-score">{p.score} pts</span>
          </div>
        ))}
      </div>
    </div>
  );
}