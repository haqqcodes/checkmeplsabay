function ScoreGrid({ result, totalQuestions }) {
  return (
    <div className="non-live-score-grid">
      <div>
        <span>Score</span>
        <strong>{result.score}%</strong>
      </div>
      <div>
        <span>Points</span>
        <strong>{result.earned_points}/{result.max_points}</strong>
      </div>
      <div>
        <span>Correct</span>
        <strong>{result.correct_answers}/{totalQuestions}</strong>
      </div>
    </div>
  );
}

function SummaryActions({ showAttempts, onReview, onToggleAttempts, onRetry, onBackToDashboard }) {
  return (
    <div className="non-live-actions">
      <button className="btn btn--secondary" onClick={onReview}>Review Answers</button>
      <button className="btn btn--secondary" onClick={onToggleAttempts}>
        {showAttempts ? "Hide Attempts" : "Show Attempts"}
      </button>
      <button className="btn btn--secondary" onClick={onRetry}>Try Again</button>
      <button className="btn btn--secondary" onClick={onBackToDashboard}>Back to Dashboard</button>
    </div>
  );
}

function AttemptHistorySection({ showAttempts, attemptsLoading, attemptsError, attemptHistory }) {
  if (!showAttempts) return null;

  return (
    <section className="attempt-history">
      <h2>All Attempts</h2>
      {attemptsLoading ? <p className="non-live-muted">Loading attempts...</p> : null}
      {attemptsError ? <p className="non-live-error">{attemptsError}</p> : null}
      {!attemptsLoading && !attemptsError && Array.isArray(attemptHistory) && attemptHistory.length === 0 ? (
        <p className="non-live-muted">No attempts found for this quiz.</p>
      ) : null}
      {!attemptsLoading && !attemptsError && Array.isArray(attemptHistory)
        ? attemptHistory.map((attempt) => (
            <div className="non-live-score-grid attempt-history-grid" key={attempt.attempt_id}>
              <div><span>Date Attempted</span><strong>{new Date(attempt.completed_at).toLocaleDateString()}</strong></div>
              <div><span>Score</span><strong>{attempt.score}%</strong></div>
              <div><span>Points</span><strong>{attempt.earned_points}/{attempt.max_points}</strong></div>
            </div>
          ))
        : null}
    </section>
  );
}

function AttemptSummaryHeader({ result, totalQuestions, showAttempts, onReview, onToggleAttempts, onRetry, onBackToDashboard }) {
  return (
    <>
      <h1>Attempt Submitted</h1>
      <ScoreGrid result={result} totalQuestions={totalQuestions} />
      <SummaryActions
        showAttempts={showAttempts}
        onReview={onReview}
        onToggleAttempts={onToggleAttempts}
        onRetry={onRetry}
        onBackToDashboard={onBackToDashboard}
      />
    </>
  );
}

export default function AttemptSummary({
  result,
  totalQuestions,
  showAttempts,
  attemptsLoading,
  attemptsError,
  attemptHistory,
  onReview,
  onToggleAttempts,
  onRetry,
  onBackToDashboard,
}) {
  return (
    <section className="non-live-card">
      <AttemptSummaryHeader
        result={result}
        totalQuestions={totalQuestions}
        showAttempts={showAttempts}
        onReview={onReview}
        onToggleAttempts={onToggleAttempts}
        onRetry={onRetry}
        onBackToDashboard={onBackToDashboard}
      />
      <AttemptHistorySection
        showAttempts={showAttempts}
        attemptsLoading={attemptsLoading}
        attemptsError={attemptsError}
        attemptHistory={attemptHistory}
      />
    </section>
  );
}
