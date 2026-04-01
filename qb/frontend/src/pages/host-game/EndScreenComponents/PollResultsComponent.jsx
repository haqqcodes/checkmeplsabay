import "../EndPage.css";

export default function PollResultsComponent({ breakdown = {}, answers = [] }) {
  const total = Object.values(breakdown).reduce((sum, count) => sum + count, 0);

  return (
    <div className="leaderboard">
      <h2 className="slide-title">Poll Results</h2>
      <div className="leaderboard-list">
        {answers.map((answer) => {
          const count = breakdown[String(answer.id)] ?? 0;
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div key={answer.id} className="leaderboard-row poll-row">
              <div className="poll-row-header">
                <span className="leaderboard-name">{answer.answer_text}</span>
                <span className="leaderboard-score">{pct}% ({count})</span>
              </div>
              <div className="poll-bar-track">
                <div className="poll-bar-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}