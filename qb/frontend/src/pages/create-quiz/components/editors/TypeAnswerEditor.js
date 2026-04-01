import TextListEditor from "./TextListEditor";

export default function TypeAnswerEditor({ question, onChange }) {
  return (
    <TextListEditor
      label="Correct answers (accepted)"
      values={question.correct_answers || []}
      onChange={(correct_answers) => onChange({ correct_answers })}
      placeholderPrefix="Accepted answer"
      addButtonLabel="+ Add accepted answer"
    />
  );
}
