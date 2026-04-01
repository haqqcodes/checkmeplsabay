import { ADD_QUESTION_ACTIONS } from "../constants";
import QuestionEditor from "./QuestionEditor";

function QuestionAddActions({ onAddQuestion }) {
  return (
    <div className="create-add-actions">
      {ADD_QUESTION_ACTIONS.map((action) => (
        <button
          key={action.type}
          type="button"
          className="btn btn--secondary"
          onClick={() => onAddQuestion(action.type)}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}

export default function QuestionList({
  questions,
  onAddQuestion,
  onUpdateQuestion,
  onRemoveQuestion,
}) {
  return (
    <>
      <div className="create-questions-header">
        <h2>Questions ({questions.length})</h2>
        <QuestionAddActions onAddQuestion={onAddQuestion} />
      </div>
      {questions.map((question, index) => (
        <QuestionEditor
          key={`${question.question_type}-${index}`}
          question={question}
          index={index}
          total={questions.length}
          onUpdate={onUpdateQuestion}
          onRemove={onRemoveQuestion}
        />
      ))}
    </>
  );
}
