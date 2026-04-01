function updateAreaValue(values, index, nextValue) {
  const copy = [...values];
  copy[index] = nextValue;
  return copy;
}

function TextAreaListRow({ labelPrefix, value, index, onValueChange }) {
  return (
    <div className="create-answer-row create-stack-row">
      <label className="create-stack-row-label">{labelPrefix} {index + 1}</label>
      <textarea
        value={value}
        onChange={(event) => onValueChange(index, event.target.value)}
        required
      />
    </div>
  );
}

export default function TextAreaListEditor({ label, labelPrefix, values, onChange }) {
  const onValueChange = (index, nextValue) => onChange(updateAreaValue(values, index, nextValue));

  return (
    <>
      <label>{label}</label>
      {values.map((value, index) => (
        <TextAreaListRow
          key={`${label}-${index}`}
          labelPrefix={labelPrefix}
          value={value}
          index={index}
          onValueChange={onValueChange}
        />
      ))}
    </>
  );
}
