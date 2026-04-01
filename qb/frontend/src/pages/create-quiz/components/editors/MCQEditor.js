import ChoiceAnswersEditor from "./ChoiceAnswersEditor";

function createMCQAnswerItem(length) {
  return { answer_text: "", is_correct: false, order: length + 1 };
}

export default function MCQEditor({ question, onChange }) {
  return (
    <ChoiceAnswersEditor
      label="Answers"
      items={question.answers || []}
      onChange={(answers) => onChange({ answers })}
      showCorrect
      addButtonLabel="+ Add answer"
      placeholderPrefix="Answer"
      createNewItem={createMCQAnswerItem}
    />
  );
}
