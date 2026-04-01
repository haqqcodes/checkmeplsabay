function updateChoice(items, index, patch) {
  const copy = [...items];
  copy[index] = { ...copy[index], ...patch };
  return copy;
}

function ChoiceAnswerRow({ item, index, showCorrect, placeholderPrefix, onItemChange }) {
  return (
    <div className="create-answer-row">
      <input
        placeholder={`${placeholderPrefix} ${index + 1}`}
        value={item.answer_text}
        onChange={(event) => onItemChange(index, { answer_text: event.target.value })}
        required
      />
      {showCorrect ? (
        <label className="checkbox">
          <input
            type="checkbox"
            checked={Boolean(item.is_correct)}
            onChange={(event) => onItemChange(index, { is_correct: event.target.checked })}
          />
          Correct
        </label>
      ) : null}
    </div>
  );
}

function ChoiceAnswerRows({ label, items, showCorrect, placeholderPrefix, onItemChange }) {
  return items.map((item, index) => (
    <ChoiceAnswerRow
      key={`${label}-${index}`}
      item={item}
      index={index}
      showCorrect={showCorrect}
      placeholderPrefix={placeholderPrefix}
      onItemChange={onItemChange}
    />
  ));
}

function AddChoiceButton({ addButtonLabel, onClick }) {
  return (
    <button type="button" className="btn btn--secondary" onClick={onClick}>
      {addButtonLabel}
    </button>
  );
}

export default function ChoiceAnswersEditor({
  label,
  items,
  onChange,
  showCorrect,
  addButtonLabel,
  placeholderPrefix,
  createNewItem,
}) {
  const onItemChange = (index, patch) => onChange(updateChoice(items, index, patch));
  const addItem = () => onChange([...items, createNewItem(items.length)]);

  return (
    <>
      <label>{label}</label>
      <ChoiceAnswerRows
        label={label}
        items={items}
        showCorrect={showCorrect}
        placeholderPrefix={placeholderPrefix}
        onItemChange={onItemChange}
      />
      <AddChoiceButton addButtonLabel={addButtonLabel} onClick={addItem} />
    </>
  );
}
