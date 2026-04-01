import "./TopPicksSection.css";
import TopPicks from "./TopPicks";

function TopPicksSection({ quizzes, loading, onHost }) {
  return (
    <section className="top-card big-card">
      <h2 className="top-header">Top Picks</h2>
      <div className="top-content">
        <TopPicks quizzes={quizzes} loading={loading} onHost={onHost} />
      </div>
    </section>
  );
}

export default TopPicksSection;
