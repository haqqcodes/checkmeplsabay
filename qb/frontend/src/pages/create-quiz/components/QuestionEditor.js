import { QUESTION_TYPE_LABELS } from "../constants";
import CodeAnalysisEditor from "./editors/CodeAnalysisEditor";
import CodeDragDropEditor from "./editors/CodeDragDropEditor";
import MCQEditor from "./editors/MCQEditor";
import PollEditor from "./editors/PollEditor";
import TypeAnswerEditor from "./editors/TypeAnswerEditor";

function QuestionHeader({ question, index, total, onRemove }) {
  const label = QUESTION_TYPE_LABELS[question.question_type] || question.question_type;

  return (
    <div className="create-question-top">
      <strong>
        {`Q${index + 1}: ${label}`}
        {question.difficulty ? <span className={`create-difficulty-badge ${question.difficulty}`}>{question.difficulty}</span> : null}
      </strong>
      <div className="create-question-actions">
        <button type="button" className="btn create-danger" onClick={() => onRemove(index)}>Remove</button>
      </div>
    </div>
  );
}

function QuestionTextField({ question, onPatch }) {
  return (
    <>
      <label>Question text</label>
      <input
        aria-label="Question text"
        value={question.question_text}
        onChange={(event) => onPatch({ question_text: event.target.value })}
        required
      />
    </>
  );
}

function PointsField({ question, onPatch }) {
  if (question.question_type === "poll") return null;

  return (
    <>
      <label>Points</label>
      <input
        aria-label="Points"
        type="number"
        min={0}
        value={question.points}
        onChange={(event) => onPatch({ points: Math.max(0, Number(event.target.value)) })}
      />
    </>
  );
}

function DifficultyField({ question, onPatch }) {
  return (
    <>
      <label>Difficulty</label>
      <select
        aria-label="Difficulty"
        value={question.difficulty || "medium"}
        onChange={(event) => onPatch({ difficulty: event.target.value })}
      >
        <option value="easy">Easy</option>
        <option value="medium">Medium</option>
        <option value="hard">Hard</option>
      </select>
    </>
  );
}

function QuestionBaseFields({ question, onPatch }) {
  return (
    <>
      <QuestionTextField question={question} onPatch={onPatch} />
      <PointsField question={question} onPatch={onPatch} />
      <DifficultyField question={question} onPatch={onPatch} />
    </>
  );
}

function TypeSpecificEditor({ question, onPatch }) {
  if (question.question_type === "multiple_choice") return <MCQEditor question={question} onChange={onPatch} />;
  if (question.question_type === "poll") return <PollEditor question={question} onChange={onPatch} />;
  if (question.question_type === "type_answer") return <TypeAnswerEditor question={question} onChange={onPatch} />;
  if (question.question_type === "code_analysis") return <CodeAnalysisEditor question={question} onChange={onPatch} />;
  if (question.question_type === "code_drag_drop") return <CodeDragDropEditor question={question} onChange={onPatch} />;
  return null;
}

export default function QuestionEditor({ question, index, total, onUpdate, onRemove }) {
  const onPatch = (patch) => onUpdate(index, patch);

  return (
    <div className="question">
      <QuestionHeader question={question} index={index} total={total} onRemove={onRemove} />
      <QuestionBaseFields question={question} onPatch={onPatch} />
      <TypeSpecificEditor question={question} onPatch={onPatch} />
    </div>
  );
}
