import httpClient from "../api/httpClient";

export async function createGame(quizID) {
  const response = await httpClient.post("/games/create/", { quiz_id: quizID });
  return response.data;
}

export async function joinGame(pin, name) {
  const response = await httpClient.post("/games/join/", { pin, name });
  return response.data;
}
