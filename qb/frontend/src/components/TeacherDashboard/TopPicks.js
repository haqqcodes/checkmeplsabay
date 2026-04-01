import TopPicksQuiz from "./TopPicksQuiz";

function TopPicks({ quizzes, loading, onHost }) {
  const topPicks = [...quizzes]
    .filter((quiz) => typeof quiz.recommended_score === "number")
    .sort((a, b) => b.recommended_score - a.recommended_score)
    .slice(0, 15);

  if (loading) {
    return <p>Loading top picks...</p>;
  }

  if (topPicks.length === 0) {
    return <p>No recommended quizzes available yet.</p>;
  }

  return (
    <div className="top-picks-list">
      {topPicks.map((quiz, index) => (
        <TopPicksQuiz
          key={quiz.id}
          quiz={quiz}
          rank={index + 1}
          onHost={onHost}
        />
      ))}
    </div>
  );
}

export default TopPicks;
