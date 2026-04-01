function TopPicksQuiz({ quiz, rank, onHost }) {
  return (
    <button onClick={() => onHost(quiz.id)} className="top-pick-row">
      <div className="top-pick-rank">#{rank}</div>

      <div className="top-pick-main">
        <div className="top-pick-title-row">
          <span>{quiz.title}</span>
        </div>

        <div className="top-pick-meta">
          <span>Questions: {quiz.question_count}</span>
        </div>

        {quiz.description && (
          <p className="top-pick-description">{quiz.description}</p>
        )}
      </div>
    </button>
  );
}

export default TopPicksQuiz;
