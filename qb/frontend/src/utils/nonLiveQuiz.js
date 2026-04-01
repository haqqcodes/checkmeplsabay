export function getQuestionKey(question) {
  return `${question.question_type}:${question.question_id}`;
}

export function normalizeSelectedIds(value) {
  if (Array.isArray(value)) return value;
  if (value === undefined || value === null || value === "") return [];
  return [value];
}

export function hasAnswerValue(value) {
  if (Array.isArray(value)) return value.length > 0;
  if (value === undefined || value === null) return false;
  return String(value).trim() !== "";
}

export function countAnsweredQuestions(questions, answers) {
  return questions.filter((question) => hasAnswerValue(answers[getQuestionKey(question)])).length;
}

export function getSelectionLimit(question) {
  if (!question) return 1;
  if (question.question_type === "poll") return 1;
  if (question.question_type !== "multiple_choice" && question.question_type !== "code_analysis") return 1;

  const count = Number(question.correct_answer_count);
  return Number.isFinite(count) && count > 0 ? count : 1;
}

export function buildAttemptPayload(questions, answers) {
  return questions
    .map((question) => {
      const answer = answers[getQuestionKey(question)];
      if (!hasAnswerValue(answer)) return null;
      return {
        question_type: question.question_type,
        question_id: question.question_id,
        answer,
      };
    })
    .filter(Boolean);
}

export function formatReviewAnswer(value) {
  if (Array.isArray(value)) return value.length ? value.join("\n") : "No answer";
  if (value === null || value === undefined) return "No answer";

  const text = String(value).trim();
  return text || "No answer";
}

export function getResultTotalQuestions(result, quiz, reviewItems) {
  if (result?.total_questions) return result.total_questions;
  if (quiz?.questions?.length) return quiz.questions.length;
  return reviewItems.length;
}
