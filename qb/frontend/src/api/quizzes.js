// src/api/quizzes.js
import httpClient from "./httpClient";

export async function listQuizzes() {
  const res = await httpClient.get("/quizzes/");
  return res.data;
}

export async function getQuiz(id) {
  const res = await httpClient.get(`/quizzes/${id}/`);
  return res.data;
}

export async function createQuiz(payload) {
  const res = await httpClient.post("/quizzes/", payload);
  return res.data;
}

export async function updateQuiz(id, patch) {
  const res = await httpClient.patch(`/quizzes/${id}/`, patch);
  return res.data;
}

export async function deleteQuiz(id) {
  await httpClient.delete(`/quizzes/${id}/`);
}
