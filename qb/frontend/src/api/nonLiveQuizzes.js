import httpClient from "./httpClient";

export async function listPublicQuizzes() {
  const res = await httpClient.get("/quizzes/public/");
  return res.data;
}

export async function getPublicQuizForAttempt(quizId) {
  const res = await httpClient.get(`/quizzes/public/${quizId}/take/`);
  return res.data;
}

export async function submitPublicQuizAttempt(quizId, answers) {
  const res = await httpClient.post(`/quizzes/public/${quizId}/submit/`, { answers });
  return res.data;
}

export async function getPreviousPublicQuizAttemptResult(quizId, attemptId) {
  const res = await httpClient.get(`/quizzes/public/${quizId}/attempts/${attemptId}/`);
  return res.data;
}

export async function getPublicQuizAttemptHistory(quizId) {
  const res = await httpClient.get(`/quizzes/public/${quizId}/attempts/`);
  return res.data;
}
