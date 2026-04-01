import { getCodeQuestionPrompt, getCodeTemplate } from "../../constants";
import ChoiceAnswersEditor from "./ChoiceAnswersEditor";
import TextListEditor from "./TextListEditor";

function createCodeAnswerItem(length) {
  return { answer_text: "", is_correct: false, order: length + 1 };
}

function getAnalysisLabel(type) {
  if (type === "bug") return "Bug Detection";
  if (type === "complexity") return "Complexity Estimation";
  return "Output Prediction";
}

function CodeLanguageField({ question, onChange }) {
  function onLanguageChange(nextLanguage) {
    const patch = { language: nextLanguage };
    if (!question.code_snippet?.trim()) patch.code_snippet = getCodeTemplate(nextLanguage);
    onChange(patch);
  }

  return (
    <>
      <label>Language</label>
      <select value={question.language || "python"} onChange={(event) => onLanguageChange(event.target.value)}>
        <option value="python">Python</option>
        <option value="java">Java</option>
      </select>
    </>
  );
}

function AnalysisTypeField({ question, onChange }) {
  function onAnalysisTypeChange(nextType) {
    onChange({ analysis_type: nextType, question_text: getCodeQuestionPrompt(nextType) });
  }

  return (
    <>
      <label>Analysis Type</label>
      <select
        value={question.analysis_type || "output"}
        onChange={(event) => onAnalysisTypeChange(event.target.value)}
      >
        <option value="output">Output Prediction</option>
        <option value="bug">Bug Detection</option>
        <option value="complexity">Complexity Estimation</option>
      </select>
    </>
  );
}

function CodeSnippetEditor({ question, onChange }) {
  const language = question.language || "python";
  const analysisType = question.analysis_type || "output";

  return (
    <>
      <label>Code Snippet</label>
      <div className="create-code-editor">
        <div className="create-code-editor__header">
          <span className="create-code-editor__badge">{language === "python" ? "Python" : "Java"}</span>
          <span className="create-code-editor__label">{getAnalysisLabel(analysisType)}</span>
        </div>
        <button type="button" className="btn btn--secondary" onClick={() => onChange({ code_snippet: getCodeTemplate(language) })}>
          Reset code template
        </button>
        <textarea
          className="create-code-textarea"
          value={question.code_snippet || ""}
          onChange={(event) => onChange({ code_snippet: event.target.value })}
          rows={10}
          required
        />
      </div>
    </>
  );
}

function AnswerOptionsField({ question, onChange }) {
  return (
    <ChoiceAnswersEditor
      label="Answer Options"
      items={question.answers || []}
      onChange={(answers) => onChange({ answers })}
      showCorrect
      addButtonLabel="+ Add answer"
      placeholderPrefix="Answer"
      createNewItem={createCodeAnswerItem}
    />
  );
}


export default function CodeAnalysisEditor({ question, onChange }) {
  return (
    <>
      <div className="create-code-section-title">Code Analysis Settings</div>
      <CodeLanguageField question={question} onChange={onChange} />
      <AnalysisTypeField question={question} onChange={onChange} />
      <CodeSnippetEditor question={question} onChange={onChange} />
      <AnswerOptionsField question={question} onChange={onChange} />
    </>
  );
}
