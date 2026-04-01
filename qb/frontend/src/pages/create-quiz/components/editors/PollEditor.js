import ChoiceAnswersEditor from "./ChoiceAnswersEditor";

function createPollOptionItem(length) {
  return { answer_text: "", order: length + 1, response_count: 0 };
}

export default function PollEditor({ question, onChange }) {
  return (
    <ChoiceAnswersEditor
      label="Poll options"
      items={question.answers || []}
      onChange={(answers) => onChange({ answers })}
      showCorrect={false}
      addButtonLabel="+ Add option"
      placeholderPrefix="Option"
      createNewItem={createPollOptionItem}
    />
  );
}
