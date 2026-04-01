import { QuizCard } from "./QuizCard";

export function FriendsQuizzes({quizzes, onVote}) {
  return (
    <>
      <h3>Quizzes your friends have done</h3>
      {quizzes.length > 0 ? (
        <div className="quiz-grid">
          {quizzes.map((quiz) => (
            <QuizCard
              key={quiz.id}
              title={quiz.title}
              description={quiz.description}
              creatorUsername={quiz.creator_username}
              linkTo={`/quiz/${quiz.id}`}
              rating={quiz.rating}
              quizId={quiz.id}
              onVote={onVote}
            />
          ))}
        </div>
      ) : (
        <p>Your friends haven't attempted any quizzes yet</p>
      )}
    </>
  );
}