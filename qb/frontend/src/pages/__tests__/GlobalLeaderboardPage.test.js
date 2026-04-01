import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import GlobalLeaderboardPage from "../GlobalLeaderboardPage";
import httpClient, { getStoredToken, clearStoredTokens } from "../../api/httpClient";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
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

describe("GlobalLeaderboardPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("redirects to login if no token is found", async () => {
    getStoredToken.mockReturnValue(null);
    render(<MemoryRouter><GlobalLeaderboardPage /></MemoryRouter>);
    expect(mockNavigate).toHaveBeenCalledWith("/login");
  });

  it("fetches and renders leaderboard successfully, handles pagination boundaries", async () => {
    getStoredToken.mockReturnValue("valid-token");
    httpClient.get.mockResolvedValue({ data: { results: [{}], count: 20 } });
    
    render(<MemoryRouter><GlobalLeaderboardPage /></MemoryRouter>);
    
    // Fix: Wait for DOM to update first!
    await waitFor(() => expect(screen.getByTestId("table-length")).toHaveTextContent("1"));
    expect(httpClient.get).toHaveBeenCalledWith("/leaderboard/global/", { params: { page: 1, page_size: 10 } });
    
    // Test Back button
    fireEvent.click(screen.getByTestId("back-btn"));
    expect(mockNavigate).toHaveBeenCalledWith(-1);

    // Test Next Page
    fireEvent.click(screen.getByTestId("next-btn"));
    await waitFor(() => expect(screen.getByTestId("page-val")).toHaveTextContent("2"));
    expect(httpClient.get).toHaveBeenCalledWith("/leaderboard/global/", { params: { page: 2, page_size: 10 } });

    // Test Next Boundary (cannot exceed max pages)
    fireEvent.click(screen.getByTestId("next-btn"));
    await waitFor(() => expect(screen.getByTestId("page-val")).toHaveTextContent("2"));

    // Test Prev Page
    fireEvent.click(screen.getByTestId("prev-btn"));
    await waitFor(() => expect(screen.getByTestId("page-val")).toHaveTextContent("1"));

    // Test Prev Boundary (cannot go below 1)
    fireEvent.click(screen.getByTestId("prev-btn"));
    await waitFor(() => expect(screen.getByTestId("page-val")).toHaveTextContent("1"));
  });

  it("handles missing results array gracefully", async () => {
    getStoredToken.mockReturnValue("valid-token");
    httpClient.get.mockResolvedValue({ data: { results: undefined, count: 0 } });
    render(<MemoryRouter><GlobalLeaderboardPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByTestId("table-length")).toHaveTextContent("0"));
  });

  it("clears token and redirects to login on 401 error", async () => {
    getStoredToken.mockReturnValue("valid-token");
    httpClient.get.mockRejectedValue({ response: { status: 401 } });
    render(<MemoryRouter><GlobalLeaderboardPage /></MemoryRouter>);
    await waitFor(() => expect(clearStoredTokens).toHaveBeenCalled());
    expect(mockNavigate).toHaveBeenCalledWith("/login");
  });

  it("sets specific error detail if provided", async () => {
    getStoredToken.mockReturnValue("valid-token");
    httpClient.get.mockRejectedValue({ response: { data: { detail: "Custom Error" } } });
    render(<MemoryRouter><GlobalLeaderboardPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByTestId("error-msg")).toHaveTextContent("Custom Error"));
  });

  it("sets fallback error message if standard error occurs", async () => {
    getStoredToken.mockReturnValue("valid-token");
    httpClient.get.mockRejectedValue({ message: "Network Error" });
    render(<MemoryRouter><GlobalLeaderboardPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByTestId("error-msg")).toHaveTextContent("Network Error"));
  });
});