import "./leaderboard.css";
import Navbar from "../Navbar/Navbar";
import Footer from "../Footer";

function LeaderboardPageLayout({
  title,
  subtitle,
  onBack,
  loading,
  error,
  children,
}) {
  return (
    <div className="leaderboard-page">
      <Navbar />

      <main className="leaderboard-main">
        <h1 className="leaderboard-title">{title}</h1>
        <p className="leaderboard-subtitle">{subtitle}</p>

        <button
          className="btn btn--secondary leaderboard-back-button"
          onClick={onBack}
        >
          Back
        </button>

        {loading ? <p className="leaderboard-message">Loading leaderboard...</p> : null}
        {!loading && error ? <p className="leaderboard-error">{error}</p> : null}
        {!loading && !error ? children : null}
      </main>

      <Footer />
    </div>
  );
}

export default LeaderboardPageLayout;