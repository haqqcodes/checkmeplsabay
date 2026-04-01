export default function QuizHeader({ currentIndex, totalQuestions, answeredCount }) {
  return (
    <header className="non-live-header">
      <div className="non-live-progress">
        <span>
          Question {currentIndex + 1}/{totalQuestions}
        </span>
        <span>
          Answered {answeredCount}/{totalQuestions}
        </span>
      </div>
    </header>
  );
}
