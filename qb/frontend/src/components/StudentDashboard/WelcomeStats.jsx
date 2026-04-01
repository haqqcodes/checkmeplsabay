export function WelcomeStats({user, stats, onJoin}) {
  return (
    <section className="stats-container">
      <header>
        <h1>
          Welcome back
          {user && (
            <>, <span className="student-name">{user.display_name || user.username}</span></>
          )}
          !
        </h1>
      </header>
      <div className="stat-card">
        <h3>Total Quizzes</h3>
        <p className="stat-value">{stats.total_attempts}</p>
      </div>
      <div className="stat-card">
        <h3>Average Score</h3>
        <p className="stat-value">{stats.average_score}%</p>
      </div>
      <button className="join-game-btn" onClick={onJoin}>Join Game</button>
    </section>
  );
}