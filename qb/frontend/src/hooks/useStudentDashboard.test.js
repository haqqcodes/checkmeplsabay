import { renderHook, waitFor, act } from "@testing-library/react";
import { useStudentDashboard } from "./useStudentDashboard";
import httpClient from "../api/httpClient";

jest.mock("../api/httpClient", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe("useStudentDashboard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("loads dashboard data and leaderboard successfully", async () => {
    httpClient.get
      .mockResolvedValueOnce({
        data: {
          stats: { total_attempts: 7, average_score: 82 },
          attempted_quizzes: [
            { attempt_id: 1, quiz_id: 11, rating: 3, quiz_title: "Quiz A" },
          ],
          recommended: {
            rec_quizzes: [
              { id: 21, title: "Quiz B", rating: 5 },
              { id: 22, title: "Quiz C", rating: 2 },
            ],
            total_pages: 4,
          },
          friends_quizzes: [
            { id: 31, title: "Quiz D", rating: 1 },
          ],
        },
      })
      .mockResolvedValueOnce({
        data: {
          results: [
            { id: 1, display_name: "Student 1", score: 500 },
          ],
        },
      });

    const { result } = renderHook(() => useStudentDashboard(2));

    await waitFor(() => {
      expect(result.current.stats.total_attempts).toBe(7);
    });

    expect(httpClient.get).toHaveBeenNthCalledWith(
      1,
      "/dashboard/student/?page=2"
    );
    expect(httpClient.get).toHaveBeenNthCalledWith(2, "/leaderboard/friends/");

    expect(result.current.stats).toEqual({ total_attempts: 7, average_score: 82 });
    expect(result.current.attempts).toHaveLength(1);
    expect(result.current.quizzes).toHaveLength(2);
    expect(result.current.friendsQuizzes).toHaveLength(1);
    expect(result.current.paginationInfo).toEqual({ total_pages: 4 });
    expect(result.current.leaderboard).toHaveLength(1);
    expect(result.current.error).toBe("");
  });

  test("falls back to safe defaults when dashboard payload is missing fields", async () => {
    httpClient.get
      .mockResolvedValueOnce({
        data: {},
      })
      .mockResolvedValueOnce({
        data: {},
      });

    const { result } = renderHook(() => useStudentDashboard(1));

    await waitFor(() => {
      expect(result.current.stats).toEqual({ total_attempts: 0, average_score: 0 });
    });

    expect(result.current.attempts).toEqual([]);
    expect(result.current.quizzes).toEqual([]);
    expect(result.current.friendsQuizzes).toEqual([]);
    expect(result.current.paginationInfo).toEqual({ total_pages: 1 });
    expect(result.current.leaderboard).toEqual([]);
  });

  test("sets error when dashboard request fails", async () => {
    httpClient.get
      .mockRejectedValueOnce({
        response: {
          data: {
            detail: "Dashboard failed",
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          results: [],
        },
      });

    const { result } = renderHook(() => useStudentDashboard(1));

    await waitFor(() => {
      expect(result.current.error).toBe("Dashboard failed");
    });

    expect(result.current.leaderboard).toEqual([]);
  });

  test("falls back to message when dashboard request fails without response detail", async () => {
    httpClient.get
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({
        data: {
          results: [],
        },
      });

    const { result } = renderHook(() => useStudentDashboard(1));

    await waitFor(() => {
      expect(result.current.error).toBe("Network error");
    });
  });

  test("uses empty leaderboard when leaderboard request fails", async () => {
    httpClient.get
      .mockResolvedValueOnce({
        data: {
          stats: { total_attempts: 2, average_score: 70 },
          attempted_quizzes: [],
          recommended: { rec_quizzes: [], total_pages: 1 },
          friends_quizzes: [],
        },
      })
      .mockRejectedValueOnce(new Error("Leaderboard failed"));

    const { result } = renderHook(() => useStudentDashboard(1));

    await waitFor(() => {
      expect(result.current.stats.total_attempts).toBe(2);
    });

    expect(result.current.leaderboard).toEqual([]);
  });

  test("updates ratings across quizzes, friend quizzes, and attempts", async () => {
    httpClient.get
      .mockResolvedValueOnce({
        data: {
          stats: { total_attempts: 3, average_score: 88 },
          attempted_quizzes: [
            { attempt_id: 1, quiz_id: 11, rating: 1 },
            { attempt_id: 2, quiz_id: 99, rating: 4 },
          ],
          recommended: {
            rec_quizzes: [
              { id: 11, title: "Quiz A", rating: 1 },
              { id: 22, title: "Quiz B", rating: 2 },
            ],
            total_pages: 1,
          },
          friends_quizzes: [
            { id: 11, title: "Quiz A", rating: 1 },
            { id: 33, title: "Quiz C", rating: 5 },
          ],
        },
      })
      .mockResolvedValueOnce({
        data: { results: [] },
      });

    const { result } = renderHook(() => useStudentDashboard(1));

    await waitFor(() => {
      expect(result.current.quizzes).toHaveLength(2);
    });

    httpClient.post.mockResolvedValueOnce({ data: { rating: 9 } });

    act(() => {
      result.current.handleVote(11, "upvote");
    });

    expect(httpClient.post).toHaveBeenCalledWith("/quizzes/11/upvote/");

    await waitFor(() => {
      expect(result.current.quizzes.find((q) => q.id === 11).rating).toBe(9);
    });

    expect(result.current.friendsQuizzes.find((q) => q.id === 11).rating).toBe(9);
    expect(result.current.attempts.find((a) => a.quiz_id === 11).rating).toBe(9);
    expect(result.current.quizzes.find((q) => q.id === 22).rating).toBe(2);
    expect(result.current.attempts.find((a) => a.quiz_id === 99).rating).toBe(4);
  });

  test("reruns dashboard request when currentPage changes", async () => {
    httpClient.get
      .mockResolvedValue({
        data: {
          stats: { total_attempts: 1, average_score: 50 },
          attempted_quizzes: [],
          recommended: { rec_quizzes: [], total_pages: 1 },
          friends_quizzes: [],
          results: [],
        },
      });

    const { rerender } = renderHook(
      ({ page }) => useStudentDashboard(page),
      { initialProps: { page: 1 } }
    );

    await waitFor(() => {
      expect(httpClient.get).toHaveBeenCalledWith("/dashboard/student/?page=1");
    });

    rerender({ page: 3 });

    await waitFor(() => {
      expect(httpClient.get).toHaveBeenCalledWith("/dashboard/student/?page=3");
    });
  });
});