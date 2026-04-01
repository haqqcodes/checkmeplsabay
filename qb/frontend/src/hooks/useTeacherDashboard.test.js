import { renderHook, act, waitFor } from "@testing-library/react";
import useTeacherDashboard from "./useTeacherDashboard";
import httpClient, { getStoredToken } from "../api/httpClient";
import { createGame } from "./games";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

jest.mock("../api/httpClient", () => ({
  __esModule: true,
  default: { get: jest.fn(), delete: jest.fn() },
  getStoredToken: jest.fn(),
}));

jest.mock("./games", () => ({
  createGame: jest.fn(),
}));

describe("useTeacherDashboard", () => {
  const mockConfirm = jest.spyOn(window, "confirm");

  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
  });

  it("redirects to login if no token is found", async () => {
    getStoredToken.mockReturnValue(null);
    await act(async () => {
      renderHook(() => useTeacherDashboard());
    });
    expect(mockNavigate).toHaveBeenCalledWith("/login");
  });

  it("loads dashboard data successfully", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({
      data: {
        teacher: { display_name: "Mr. Smith" },
        quizzes: [{ id: 1, title: "Math" }, { id: 2, title: "Science" }],
        recent_activity: [{ id: 1 }],
        stats: { total_quizzes: 2 },
      },
    });

    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.name).toBe("Mr. Smith");
    expect(result.current.quizzes.length).toBe(2);
    expect(result.current.recentActivity.length).toBe(1);
    expect(result.current.stats.total_quizzes).toBe(2);
  });

  it("handles empty dashboard data fallbacks", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: {} });
    
    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });
    
    expect(result.current.loading).toBe(false);
    expect(result.current.quizzes).toEqual([]);
    expect(result.current.recentActivity).toEqual([]);
    expect(result.current.stats.total_quizzes).toBe(0);
  });

  it("handles 401/403 errors by navigating to login", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockRejectedValue({ response: { status: 401 } });
    
    await act(async () => {
      renderHook(() => useTeacherDashboard());
    });
    
    expect(mockNavigate).toHaveBeenCalledWith("/login");
  });

  it("sets error state for other API failures", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockRejectedValue({ response: { data: { detail: "Custom Error" } } });
    
    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });
    
    expect(result.current.error).toBe("Custom Error");
  });

  it("filters quizzes by search text", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({
      data: { quizzes: [{ id: 1, title: "Math" }, { id: 2, title: "Science" }] },
    });
    
    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });
    expect(result.current.loading).toBe(false);

    act(() => { result.current.setSearch("sci"); });
    expect(result.current.filteredQuizzes.length).toBe(1);
    expect(result.current.filteredQuizzes[0].title).toBe("Science");

    act(() => { result.current.setSearch(""); });
    expect(result.current.filteredQuizzes.length).toBe(2);
  });

  it("handles handleHostQuiz success", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: {} });
    createGame.mockResolvedValue({ pin: "12345" });
    
    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });
    
    await act(async () => {
      await result.current.handleHostQuiz(1);
    });

    expect(sessionStorage.getItem("hostPin")).toBe("12345");
    expect(mockNavigate).toHaveBeenCalledWith("/host/lobby/12345");
    expect(result.current.showHostPopup).toBe(false);
  });

  it("handles handleHostQuiz error (no ID and API failure)", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: {} });
    createGame.mockRejectedValue({ message: "Game Failed" });
    
    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });
    
    await act(async () => { await result.current.handleHostQuiz(null); });
    expect(result.current.error).toBe("No quiz selected.");

    await act(async () => { await result.current.handleHostQuiz(1); });
    expect(result.current.error).toBe("Game Failed");
  });

  it("handles handleHostQuiz active game recovery", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: {} });
    
    createGame.mockRejectedValue({
      response: {
        data: { error: "You already have an active game", pin: "99999" }
      }
    });

    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });
    
    await act(async () => { await result.current.handleHostQuiz(1); });

    expect(sessionStorage.getItem("hostPin")).toBe("99999");
    expect(mockNavigate).toHaveBeenCalledWith("/host/lobby/99999");
  });

  it("handles handleRandomHostQuiz", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: { quizzes: [{ id: 99 }] } });
    createGame.mockResolvedValue({ pin: "54321" });
    
    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });

    await act(async () => { result.current.handleRandomHostQuiz(); });
    expect(createGame).toHaveBeenCalledWith(99);
  });

  it("handles handleRandomHostQuiz with no quizzes", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: { quizzes: [] } });
    
    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });

    act(() => { result.current.handleRandomHostQuiz(); });
    expect(result.current.error).toBe("No quizzes available.");
  });

  it("handles removeQuiz confirmed", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: {} });
    httpClient.delete.mockResolvedValue({});
    mockConfirm.mockReturnValue(true);
    
    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });
    
    await act(async () => { await result.current.removeQuiz(1); });
    expect(httpClient.delete).toHaveBeenCalledWith("/quizzes/1/");
  });

  it("handles removeQuiz cancelled and failed", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: {} });
    httpClient.delete.mockRejectedValue({ message: "Del Failed" });
    
    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });
    
    mockConfirm.mockReturnValue(false);
    await act(async () => { await result.current.removeQuiz(1); });
    expect(httpClient.delete).not.toHaveBeenCalled();

    mockConfirm.mockReturnValue(true);
    await act(async () => { await result.current.removeQuiz(1); });
    expect(result.current.error).toBe("Del Failed");
  });

  it("closes host popup", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: {} });
    
    let result;
    await act(async () => {
      const hook = renderHook(() => useTeacherDashboard());
      result = hook.result;
    });
    
    act(() => { result.current.closeHostPopup(); });
    expect(result.current.showHostPopup).toBe(false);
    expect(result.current.selectedQuizId).toBe(null);
  });
});