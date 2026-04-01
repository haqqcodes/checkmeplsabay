import { formatReviewAnswer } from "../../../utils/nonLiveQuiz";

function ReviewBlock({ label, value }) {
  return (
    <div className="review-block">
      <span>{label}</span>
      <pre className="review-pre">{value}</pre>
    </div>
  );
}

function ReviewActions({ reviewIndex, totalItems, onPrevious, onNext, onBack }) {
  return (
    <div className="non-live-actions">
      <button className="btn btn--secondary" onClick={onPrevious} disabled={reviewIndex === 0}>Previous</button>
      {reviewIndex < totalItems - 1 ? (
        <button className="btn btn--secondary" onClick={onNext}>Next</button>
      ) : (
        <button className="btn btn--secondary" onClick={onBack}>Back to Results</button>
      )}
    </div>
  );
}

export default function ReviewPanel({ reviewItem, reviewIndex, totalItems, onPrevious, onNext, onBack }) {
  const correctAnswer = reviewItem.question_type === "poll"
    ? "No single correct answer for poll questions."
    : formatReviewAnswer(reviewItem.correct_answer);

  return (
    <section className="non-live-card">
      <header className="non-live-review-header">
        <h1>Answer Review</h1>
        <p className="non-live-muted">Question {reviewIndex + 1}/{totalItems}</p>
      </header>
      <div className="non-live-question">
        <h2>{reviewItem.question_text}</h2>
        <p className={`review-status ${reviewItem.correct ? "ok" : "bad"}`}>{reviewItem.correct ? "Correct" : "Incorrect"}</p>
      </div>
      <ReviewBlock label="Your answer" value={formatReviewAnswer(reviewItem.submitted_answer)} />
      <ReviewBlock label="Correct answer" value={correctAnswer} />
      <ReviewActions
        reviewIndex={reviewIndex}
        totalItems={totalItems}
        onPrevious={onPrevious}
        onNext={onNext}
        onBack={onBack}
      />
    </section>
  );
}
