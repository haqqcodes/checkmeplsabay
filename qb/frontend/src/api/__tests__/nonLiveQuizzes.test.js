import httpClient from "../httpClient";
import { listPublicQuizzes, getPublicQuizForAttempt, submitPublicQuizAttempt, getPreviousPublicQuizAttemptResult, getPublicQuizAttemptHistory } from "../nonLiveQuizzes";

jest.mock("../httpClient", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
}));

describe("nonLiveQuizzes API", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("listPublicQuizzes calls GET /quizzes/public/", async () => {
    httpClient.get.mockResolvedValue({ data: ["quiz"] });
    const result = await listPublicQuizzes();
    expect(httpClient.get).toHaveBeenCalledWith("/quizzes/public/");
    expect(result).toEqual(["quiz"]);
  });

  it("getPublicQuizForAttempt calls GET /quizzes/public/:id/take/", async () => {
    httpClient.get.mockResolvedValue({ data: { id: 123 } });
    const result = await getPublicQuizForAttempt(123);
    expect(httpClient.get).toHaveBeenCalledWith("/quizzes/public/123/take/");
    expect(result).toEqual({ id: 123 });
  });

  it("submitPublicQuizAttempt calls POST /quizzes/public/:id/submit/", async () => {
    const answers = { q1: "A" };
    httpClient.post.mockResolvedValue({ data: { score: 100 } });
    const result = await submitPublicQuizAttempt(123, answers);
    expect(httpClient.post).toHaveBeenCalledWith("/quizzes/public/123/submit/", { answers });
    expect(result).toEqual({ score: 100 });
  });

  it("getPreviousPublicQuizAttemptResult calls GET /quizzes/public/:quizId/attempts/:attemptId/", async () => {
    httpClient.get.mockResolvedValue({ data: { result: "pass" } });
    const result = await getPreviousPublicQuizAttemptResult(123, 456);
    expect(httpClient.get).toHaveBeenCalledWith("/quizzes/public/123/attempts/456/");
    expect(result).toEqual({ result: "pass" });
  });

  it("getPublicQuizAttemptHistory calls GET /quizzes/public/:id/attempts/", async () => {
    httpClient.get.mockResolvedValue({ data: [{ id: 456 }] });
    const result = await getPublicQuizAttemptHistory(123);
    expect(httpClient.get).toHaveBeenCalledWith("/quizzes/public/123/attempts/");
    expect(result).toEqual([{ id: 456 }]);
  });
});