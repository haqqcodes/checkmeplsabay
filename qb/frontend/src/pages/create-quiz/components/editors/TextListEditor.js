function updateValueAt(values, index, nextValue) {
  const copy = [...values];
  copy[index] = nextValue;
  return copy;
}

function TextListRow({ value, index, placeholderPrefix, inputClassName, onValueChange }) {
  return (
    <div className="create-answer-row">
      <input
        className={inputClassName || ""}
        placeholder={`${placeholderPrefix} ${index + 1}`}
        value={value}
        onChange={(event) => onValueChange(index, event.target.value)}
        required
      />
    </div>
  );
}

export default function TextListEditor({
  label,
  values,
  onChange,
  placeholderPrefix,
  addButtonLabel,
  inputClassName,
}) {
  const onValueChange = (index, nextValue) => onChange(updateValueAt(values, index, nextValue));

  return (
    <>
      <label>{label}</label>
      {values.map((value, index) => (
        <TextListRow
          key={`${label}-${index}`}
          value={value}
          index={index}
          placeholderPrefix={placeholderPrefix}
          inputClassName={inputClassName}
          onValueChange={onValueChange}
        />
      ))}
      <button type="button" className="btn btn--secondary" onClick={() => onChange([...values, ""])}>
        {addButtonLabel}
      </button>
    </>
  );
}
