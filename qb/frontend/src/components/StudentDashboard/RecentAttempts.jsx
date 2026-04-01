import { QuizCard } from "./QuizCard";

export function RecentAttempts({ attempts, onSeeAll, onVote }) {
  return (
    <>
      <h3>
        Your Recent Attempts{" "}
        <button className="see-all-btn" onClick={onSeeAll}>See all</button>
      </h3>
      {attempts.length > 0 ? (
        <div className="quiz-grid">
          {attempts.map((attempt) => (
            <QuizCard
              key={attempt.attempt_id}
              title={attempt.quiz_title}
              description={attempt.description || attempt.quiz_description}
              creatorUsername={attempt.host_username}
              linkTo={attempt.attempt_type === "non_live"
                ? `/quiz/${attempt.quiz_id}?attempt_id=${attempt.attempt_id}`
                : `/quiz/${attempt.quiz_id}`}
              score={attempt.score}
              attemptedAt={attempt.attempted_at}
              rating={attempt.rating}
              quizId={attempt.quiz_id}
              onVote={onVote}
            />
          ))}
        </div>
      ) : (
        <p>No quizzes attempted yet. Time to start learning!</p>
      )}
    </>
  );
}