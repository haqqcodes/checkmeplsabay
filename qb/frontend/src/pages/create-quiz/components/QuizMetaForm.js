import { TAG_OPTIONS } from "../constants";

function TagSelector({ tags, onToggleTag }) {
  return (
    <>
      <label>Tags</label>
      <div className="create-tags">
        {TAG_OPTIONS.map((tag) => {
          const selected = tags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              className={`create-tag-pill ${selected ? "selected" : ""}`}
              onClick={() => onToggleTag(tag)}
            >
              <span className="create-tag-pill__text">{tag}</span>
            </button>
          );
        })}
      </div>
      {tags.length ? <p className="create-tags-help">Selected: {tags.join(", ")}</p> : null}
    </>
  );
}

function TitleAndDescriptionFields({ quiz, onFieldChange }) {
  return (
    <>
      <label>Title</label>
      <input
        aria-label="Title"
        value={quiz.title}
        onChange={(event) => onFieldChange("title", event.target.value)}
        required
      />
      <label>Description</label>
      <textarea
        aria-label="Description"
        value={quiz.description}
        onChange={(event) => onFieldChange("description", event.target.value)}
      />
    </>
  );
}

function SettingsFields({ quiz, onFieldChange }) {
  return (
    <div className="create-three-col">
      <div className="col">
        <label>Time limit per question (seconds)</label>
        <input
          aria-label="Time limit per question (seconds)"
          type="number"
          value={quiz.time_limit_per_question}
          onChange={(event) => onFieldChange("time_limit_per_question", Number(event.target.value))}
        />
      </div>
      <div className="col">
        <label>Public?</label>
        <select
          aria-label="Public?"
          value={quiz.is_public ? "yes" : "no"}
          onChange={(event) => onFieldChange("is_public", event.target.value === "yes")}
        >
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      </div>
    </div>
  );
}

export default function QuizMetaForm({ quiz, onFieldChange, onToggleTag }) {
  return (
    <>
      <TitleAndDescriptionFields quiz={quiz} onFieldChange={onFieldChange} />
      <TagSelector tags={quiz.tags} onToggleTag={onToggleTag} />
      <SettingsFields quiz={quiz} onFieldChange={onFieldChange} />
      <hr />
    </>
  );
}
