function ChoiceOptions({ question, selectedOptionIds, selectionLimit, onToggleChoice }) {
  return (
    <>
      <div className="non-live-options">
        {question.answers.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`option-btn ${selectedOptionIds.includes(option.id) ? "selected" : ""}`}
            onClick={() => onToggleChoice(question, option.id)}
          >
            {option.answer_text}
          </button>
        ))}
      </div>
      <p className="non-live-muted">
        Selected {selectedOptionIds.length}/{selectionLimit}
      </p>
    </>
  );
}

function TypeAnswerField({ question, selectedAnswer, onTypeAnswerChange }) {
  return (
    <textarea
      className="non-live-input"
      value={selectedAnswer || ""}
      maxLength={question.max_length || 200}
      placeholder="Type your answer"
      onChange={(event) => onTypeAnswerChange(question, event.target.value)}
    />
  );
}

function CodeBlockActions({ question, index, total, onMoveCodeBlock }) {
  return (
    <div className="non-live-code-actions">
      <button
        type="button"
        className="btn btn--secondary non-live-move-btn"
        aria-label={`Move block ${index + 1} up`}
        onClick={() => onMoveCodeBlock(question, index, -1)}
        disabled={index === 0}
      >
        Up
      </button>
      <button
        type="button"
        className="btn btn--secondary non-live-move-btn"
        aria-label={`Move block ${index + 1} down`}
        onClick={() => onMoveCodeBlock(question, index, 1)}
        disabled={index === total - 1}
      >
        Down
      </button>
    </div>
  );
}

function CodeDragDropField({ question, selectedAnswer, onDragStart, onDropCodeBlock, onMoveCodeBlock }) {
  const blocks = Array.isArray(selectedAnswer) ? selectedAnswer : question.code_blocks || [];

  return (
    <div className="non-live-code-list">
      {blocks.map((block, index) => (
        <div
          key={`${index}-${block}`}
          className="non-live-code-block"
          draggable
          onDragStart={() => onDragStart(index)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={() => onDropCodeBlock(question, index)}
        >
          <div className="non-live-code-content">
            <span className="non-live-code-index">{index + 1}</span>
            <pre>{block || " "}</pre>
          </div>
          <CodeBlockActions
            question={question}
            index={index}
            total={blocks.length}
            onMoveCodeBlock={onMoveCodeBlock}
          />
        </div>
      ))}
    </div>
  );
}

function CodeAnalysisSnippet({ question }) {
  if (question.question_type !== "code_analysis" || !question.code_snippet) return null;
  return (
    <div className="non-live-code-display">
      <div className="non-live-code-header">
        <span className="non-live-code-badge">{question.language}</span>
        <span className="non-live-code-badge">{question.analysis_type}</span>
      </div>
      <pre className="non-live-code-pre"><code>{question.code_snippet}</code></pre>
    </div>
  );
}

function QuestionInput(props) {
  const { question, selectedAnswer, selectedOptionIds, selectionLimit, onToggleChoice, onTypeAnswerChange, onDragStart, onDropCodeBlock, onMoveCodeBlock } = props;
  if (question.question_type === "multiple_choice" || question.question_type === "poll" || question.question_type === "code_analysis") {
    return <ChoiceOptions question={question} selectedOptionIds={selectedOptionIds} selectionLimit={selectionLimit} onToggleChoice={onToggleChoice} />;
  }
  if (question.question_type === "type_answer") {
    return <TypeAnswerField question={question} selectedAnswer={selectedAnswer} onTypeAnswerChange={onTypeAnswerChange} />;
  }
  if (question.question_type !== "code_drag_drop") return null;
  return (
    <CodeDragDropField
      question={question}
      selectedAnswer={selectedAnswer}
      onDragStart={onDragStart}
      onDropCodeBlock={onDropCodeBlock}
      onMoveCodeBlock={onMoveCodeBlock}
    />
  );
}

function QuestionContent(props) {
  const { question } = props;

  return (
    <>
      <h2>{question.question_text}</h2>
      <p className="non-live-points">{question.points} points</p>
      <CodeAnalysisSnippet question={question} />
      <QuestionInput {...props} />
    </>
  );
}

export default function QuestionRenderer(props) {
  const { question } = props;
  if (!question) return null;

  return (
    <div className="non-live-question">
      <QuestionContent {...props} />
    </div>
  );
}
