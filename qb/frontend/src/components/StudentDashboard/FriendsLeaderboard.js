export function FriendsLeaderboard({ leaderboard }) {
  return (
    <div className="leaderboard">
      <h3>Friends Leaderboard</h3>
      <div className="leaderboard-header">
        <span className="leaderboard-rank">Pos</span>
        <span className="leaderboard-name">Name</span>
        <span className="leaderboard-score">Score</span>
      </div>

      {leaderboard.length > 0 ? (
        leaderboard.map((entry) => (
          <div key={entry.username} className={entry.is_me ? "leaderboard-row-dashboard me" : "leaderboard-row-dashboard"}>
            <span className="leaderboard-rank">#{entry.rank}</span>
            <span className="leaderboard-name">{entry.display_name}</span>
            <span className="leaderboard-score">{entry.total_score} pts</span>
          </div>
        ))
        ) : (
          <div className="no-entries-message" style={{ padding: '10px', textAlign: 'center' }}>
            You have no friends with any live quizzes played right now
          </div>
        )}
      </div>
  );
}