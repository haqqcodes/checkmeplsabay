import "./LeaderboardTable.css";

function LeaderboardTable({ leaderboard, emptyMessage = "No leaderboard entries yet." }) {
  if (!leaderboard || leaderboard.length === 0) {
    return <p className="leaderboard-empty-message">{emptyMessage}</p>;
  }

  const getRankClass = (rank) => {
    if (rank === 1) return "leaderboard-rank leaderboard-rank--gold";
    if (rank === 2) return "leaderboard-rank leaderboard-rank--silver";
    if (rank === 3) return "leaderboard-rank leaderboard-rank--bronze";
    return "leaderboard-rank";
  };

  const getRowKey = (entry, index) => {
    return entry.id ?? `${entry.display_name}-${entry.rank ?? index}`;
  };

  return (
    <div className="leaderboard-table-wrapper">
      <table className="leaderboard-table">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Display Name</th>
            <th>Score</th>
          </tr>
        </thead>

        <tbody>
          {leaderboard.map((entry, index) => (
            <tr key={getRowKey(entry, index)}>
              <td>
                <span className={getRankClass(entry.rank)}>
                  #{entry.rank}
                </span>
              </td>
              <td>{entry.display_name}</td>
              <td>{entry.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default LeaderboardTable;