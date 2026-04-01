import TextAreaListEditor from "./TextAreaListEditor";

function addItemPair(question, onChange) {
  onChange({
    code_blocks: [...(question.code_blocks || []), ""],
    correct_order: [...(question.correct_order || []), ""],
  });
}

export default function CodeDragDropEditor({ question, onChange }) {
  return (
    <>
      <TextAreaListEditor
        label="Drag items"
        labelPrefix="Item"
        values={question.code_blocks || []}
        onChange={(code_blocks) => onChange({ code_blocks })}
      />
      <TextAreaListEditor
        label="Correct order"
        labelPrefix="Correct item"
        values={question.correct_order || []}
        onChange={(correct_order) => onChange({ correct_order })}
      />
      <button type="button" className="btn btn--secondary" onClick={() => addItemPair(question, onChange)}>
        + Add item pair
      </button>
    </>
  );
}
