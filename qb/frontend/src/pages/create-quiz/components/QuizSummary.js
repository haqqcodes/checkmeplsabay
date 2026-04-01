export default function QuizSummary({ quiz, id }) {
  const submitLabel = id ? "Save Changes" : "Create Quiz";
  const tags = quiz.tags.length ? quiz.tags.join(", ") : "None";

  return (
    <aside className="card create-card create-sidebar">
      <h3>Quiz Summary</h3>
      <div className="create-summary-grid">
        <div className="create-summary-item">
          <span>Total Questions</span>
          <strong>{quiz.questions_payload.length}</strong>
        </div>
        <div className="create-summary-item">
          <span>Visibility</span>
          <strong>{quiz.is_public ? "Public" : "Private"}</strong>
        </div>
      </div>
      <div className="create-summary-item">
        <span>Tags</span>
        <strong>{tags}</strong>
      </div>
      <button type="submit" form="quiz-builder-form" className="btn create-primary create-sidebar-submit">
        {submitLabel}
      </button>
      <details className="create-debug">
        <summary>Debug payload</summary>
        <pre>{JSON.stringify(quiz, null, 2)}</pre>
      </details>
    </aside>
  );
}
