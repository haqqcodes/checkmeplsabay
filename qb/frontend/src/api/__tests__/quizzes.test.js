import httpClient from "../httpClient";
import { listQuizzes, getQuiz, createQuiz, updateQuiz, deleteQuiz } from "../quizzes";

jest.mock("../httpClient", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

describe("quizzes API", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("listQuizzes calls GET /quizzes/", async () => {
    httpClient.get.mockResolvedValue({ data: ["quiz1", "quiz2"] });
    const result = await listQuizzes();
    expect(httpClient.get).toHaveBeenCalledWith("/quizzes/");
    expect(result).toEqual(["quiz1", "quiz2"]);
  });

  it("getQuiz calls GET /quizzes/:id/", async () => {
    httpClient.get.mockResolvedValue({ data: { id: 1 } });
    const result = await getQuiz(1);
    expect(httpClient.get).toHaveBeenCalledWith("/quizzes/1/");
    expect(result).toEqual({ id: 1 });
  });

  it("createQuiz calls POST /quizzes/", async () => {
    const payload = { title: "New Quiz" };
    httpClient.post.mockResolvedValue({ data: { id: 2 } });
    const result = await createQuiz(payload);
    expect(httpClient.post).toHaveBeenCalledWith("/quizzes/", payload);
    expect(result).toEqual({ id: 2 });
  });

  it("updateQuiz calls PATCH /quizzes/:id/", async () => {
    const patch = { title: "Updated" };
    httpClient.patch.mockResolvedValue({ data: { id: 1, ...patch } });
    const result = await updateQuiz(1, patch);
    expect(httpClient.patch).toHaveBeenCalledWith("/quizzes/1/", patch);
    expect(result).toEqual({ id: 1, title: "Updated" });
  });

  it("deleteQuiz calls DELETE /quizzes/:id/", async () => {
    httpClient.delete.mockResolvedValue({});
    await deleteQuiz(1);
    expect(httpClient.delete).toHaveBeenCalledWith("/quizzes/1/");
  });
});