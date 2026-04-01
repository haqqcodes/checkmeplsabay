function HostQuizPopup({
  quizzes,
  selectedQuizId,
  setSelectedQuizId,
  onClose,
  onHost,
}) {
  return (
    <div className="host-panel">
      <div className="host-panel-content">
        <button className="host-close-btn" onClick={onClose}>
          ✕
        </button>

        <h2>Select a Quiz to Host</h2>

        <div className="host-quiz-list">
          {quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className={`host-quiz-item ${
                selectedQuizId === quiz.id ? "selected" : ""
              }`}
              onClick={() => setSelectedQuizId(quiz.id)}
            >
              {quiz.title}
            </div>
          ))}
        </div>

        <button
          className="btn btn--secondary"
          disabled={!selectedQuizId}
          onClick={() => onHost(selectedQuizId)}
        >
          Host Selected Quiz
        </button>
      </div>
    </div>
  );
}

export default HostQuizPopup;
