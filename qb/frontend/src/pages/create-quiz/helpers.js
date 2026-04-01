export function normalizeLoadedQuiz(data, createBlankQuiz) {
  return {
    ...createBlankQuiz(),
    ...data,
    questions_payload: data.questions_payload ?? data.questions ?? [],
  };
}

export function patchQuestionAtIndex(questions, index, patch) {
  const copy = [...questions];
  copy[index] = { ...copy[index], ...patch };
  return copy;
}

export function removeQuestionAtIndex(questions, index) {
  return questions.filter((_, questionIndex) => questionIndex !== index);
}

export function moveQuestionByOffset(questions, index, direction) {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= questions.length) return questions;

  const copy = [...questions];
  [copy[index], copy[nextIndex]] = [copy[nextIndex], copy[index]];
  return copy;
}

function collectErrorMessages(value, path, messages) {
  if (value === null || value === undefined) return;
  if (typeof value === "string") {
    messages.push(path ? `${path}: ${value}` : value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      const nextPath = path ? `${path}[${index + 1}]` : `[${index + 1}]`;
      collectErrorMessages(item, nextPath, messages);
    });
    return;
  }
  if (typeof value === "object") {
    Object.entries(value).forEach(([key, child]) => {
      const nextPath = path ? `${path}.${key}` : key;
      collectErrorMessages(child, nextPath, messages);
    });
  }
}

function normalizeErrorMessage(message) {
  return message
    .replace(/^questions_payload\[(\d+)\]/, (_, n) => `Question ${Number(n)}`)
    .replace(/\.non_field_errors(\[\d+\])?/g, "")
    .replace(/\.question_type(\[\d+\])?/g, " (question type)");
}

export function formatApiError(payload) {
  if (!payload) return "";

  const messages = [];
  collectErrorMessages(payload, "", messages);
  return messages.map(normalizeErrorMessage).join(" | ");
}
