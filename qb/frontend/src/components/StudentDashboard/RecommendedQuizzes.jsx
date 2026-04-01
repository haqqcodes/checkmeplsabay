import { QuizCard } from "./QuizCard";

export function RecommendedQuizzes({ quizzes, onSeeAll, onVote }) {
  return (
    <>
      <h3>
        Recommended Quizzes
        <button className="see-all-btn" onClick={onSeeAll}>See all</button>
      </h3>
      {quizzes.length > 0 ? (
        <div className="quiz-grid">
          {quizzes.slice(0, 3).map((quiz) => (
            <QuizCard
              key={quiz.id}
              title={quiz.title}
              description={quiz.description}
              creatorUsername={quiz.creator_username}
              linkTo={`/quiz/${quiz.id}`}
              rating={quiz.rating}
              quizId={quiz.id}
              onVote={onVote}
              cardClassName="quiz-box recommended"
            />
          ))}
        </div>
      ) : (
        <p>No recommended quizzes yet</p>
      )}
    </>
  );
}