import { QuizCard } from "./QuizCard";

export function AttemptsModal({ attempts, onClose, onVote }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h3>
          Recent Attempts{" "}
          <button className="see-all-btn" onClick={onClose}>Close</button>
        </h3>
        <div className="quiz-grid">
          {attempts.length > 0 ? (
            attempts.map((attempt) => (
              <div key={attempt.attempt_id} onClick={onClose}>
                <QuizCard
                  title={attempt.quiz_title}
                  description={attempt.quiz_description}
                  creatorUsername={attempt.host_username}
                  linkTo={attempt.attempt_type === "non_live"
                    ? `/quiz/${attempt.quiz_id}?attempt_id=${attempt.attempt_id}`
                    : `/quiz/${attempt.quiz_id}`}
                  score={attempt.score}
                  rating={attempt.rating}
                  quizId={attempt.quiz_id}
                  onVote={onVote}
                />
              </div>
            ))
          ) : (
            <p>No attempts to show.</p>
          )}
        </div>
      </div>
    </div>
  );
}