import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import QuizLeaderboardPage from "../QuizLeaderboardPage";
import httpClient, { getStoredToken, clearStoredTokens } from "../../api/httpClient";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
  useParams: () => ({ id: "99" }),
}));

jest.mock("../../api/httpClient", () => ({
  __esModule: true,
  default: { get: jest.fn() },
  getStoredToken: jest.fn(),
  clearStoredTokens: jest.fn(),
}));

jest.mock("../../components/leaderboard/LeaderboardPageLayout", () => ({ children, onBack, error }) => (
  <div>
    <button data-testid="back-btn" onClick={onBack}>Back</button>
    <div data-testid="error-msg">{error}</div>
    {children}
  </div>
));
jest.mock("../../components/LeaderboardTable", () => ({ leaderboard }) => (
  <div data-testid="table-length">{leaderboard.length}</div>
));
jest.mock("../../components/leaderboard/LeaderboardPagination", () => ({ onNext, onPrevious, page }) => (
  <div>
    <span data-testid="page-val">{page}</span>
    <button data-testid="prev-btn" onClick={onPrevious}>Prev</button>
    <button data-testid="next-btn" onClick={onNext}>Next</button>
  </div>
));

describe("QuizLeaderboardPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("redirects to login if no token is found", async () => {
    getStoredToken.mockReturnValue(null);
    render(<MemoryRouter><QuizLeaderboardPage /></MemoryRouter>);
    expect(mockNavigate).toHaveBeenCalledWith("/login");
  });

  it("fetches leaderboard based on ID, handles back and pagination boundaries", async () => {
    getStoredToken.mockReturnValue("valid-token");
    httpClient.get.mockResolvedValue({ data: { results: [{}, {}, {}], count: 20 } });
    
    render(<MemoryRouter><QuizLeaderboardPage /></MemoryRouter>);
    
    await waitFor(() => expect(screen.getByTestId("table-length")).toHaveTextContent("3"));
    expect(httpClient.get).toHaveBeenCalledWith("/quizzes/99/leaderboard/", { params: { page: 1, page_size: 10 } });

    fireEvent.click(screen.getByTestId("back-btn"));
    expect(mockNavigate).toHaveBeenCalledWith(-1);

    fireEvent.click(screen.getByTestId("next-btn"));
    await waitFor(() => expect(screen.getByTestId("page-val")).toHaveTextContent("2"));
    fireEvent.click(screen.getByTestId("next-btn"));
    await waitFor(() => expect(screen.getByTestId("page-val")).toHaveTextContent("2"));
    
    fireEvent.click(screen.getByTestId("prev-btn"));
    await waitFor(() => expect(screen.getByTestId("page-val")).toHaveTextContent("1"));
  });

  it("handles missing results array gracefully", async () => {
    getStoredToken.mockReturnValue("valid-token");
    httpClient.get.mockResolvedValue({ data: {} });
    render(<MemoryRouter><QuizLeaderboardPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByTestId("table-length")).toHaveTextContent("0"));
  });

  it("clears token and redirects to login on 401 error", async () => {
    getStoredToken.mockReturnValue("valid-token");
    httpClient.get.mockRejectedValue({ response: { status: 401 } });
    render(<MemoryRouter><QuizLeaderboardPage /></MemoryRouter>);
    await waitFor(() => expect(clearStoredTokens).toHaveBeenCalled());
  });

  it("sets specific error detail if provided by the API", async () => {
    getStoredToken.mockReturnValue("valid-token");
    httpClient.get.mockRejectedValue({ response: { data: { detail: "Custom Quiz Error" } } });
    render(<MemoryRouter><QuizLeaderboardPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByTestId("error-msg")).toHaveTextContent("Custom Quiz Error"));
  });

  it("sets fallback error message if standard network error occurs", async () => {
    getStoredToken.mockReturnValue("valid-token");
    httpClient.get.mockRejectedValue(new Error("Network Error"));
    render(<MemoryRouter><QuizLeaderboardPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByTestId("error-msg")).toHaveTextContent("Network Error"));
  });
});