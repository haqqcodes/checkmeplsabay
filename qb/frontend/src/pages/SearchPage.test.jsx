import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import SearchPage from "./SearchPage";
import { MemoryRouter } from "react-router-dom";
import httpClient from "../api/httpClient";
import { fetchCurrentUser } from "../api/auth";
import { createGame } from "../hooks/games";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("../api/httpClient", () => ({
  get: jest.fn(),
  post: jest.fn(),
}));

jest.mock("../api/auth", () => ({
  fetchCurrentUser: jest.fn(),
}));

jest.mock("../hooks/games", () => ({
  createGame: jest.fn(),
}));

jest.mock("../components/Navbar/Navbar", () => () => <div>Navbar</div>);
jest.mock("../components/Footer", () => () => <div>Footer</div>);

describe("SearchPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
  });

  it("renders tags and quizzes on mount", async () => {
    httpClient.get.mockImplementation((url) => {
      if (url === "/tags/") return Promise.resolve({ data: ["Python", "Logic"] });
      if (url.startsWith("/search/")) return Promise.resolve({ data: [{ id: 1, title: "Test Quiz", description: "Desc", tags: ["Python"], creator: "Bob", rating: 5 }] });
      return Promise.resolve({ data: [] });
    });
    fetchCurrentUser.mockResolvedValue({ role: "STUDENT" });

    await act(async () => render(<MemoryRouter><SearchPage /></MemoryRouter>));

    expect(screen.getAllByText("Python")[0]).toBeInTheDocument();
    expect(screen.getByText("Test Quiz")).toBeInTheDocument();
  });

  it("handles fallback if API calls fail", async () => {
    httpClient.get.mockRejectedValue(new Error("API Error"));
    fetchCurrentUser.mockRejectedValue(new Error("Auth Error"));

    await act(async () => render(<MemoryRouter><SearchPage /></MemoryRouter>));
    expect(screen.getByPlaceholderText("Search quizzes...")).toBeInTheDocument();
  });

  it("updates search query, tags, and sort", async () => {
    httpClient.get.mockResolvedValue({ data: [] });
    fetchCurrentUser.mockResolvedValue({ role: "STUDENT" });

    await act(async () => render(<MemoryRouter><SearchPage /></MemoryRouter>));

    const input = screen.getByPlaceholderText("Search quizzes...");
    await act(async () => fireEvent.change(input, { target: { value: "math" } }));
    
    const popularBtn = screen.getByText("Popular");
    await act(async () => fireEvent.click(popularBtn));

    expect(httpClient.get).toHaveBeenCalledWith(expect.stringContaining("q=math"));
    expect(httpClient.get).toHaveBeenCalledWith(expect.stringContaining("sort=popular"));
  });

  it("toggles tags correctly", async () => {
    httpClient.get.mockImplementation((url) => {
      if (url === "/tags/") return Promise.resolve({ data: ["Python"] });
      return Promise.resolve({ data: [] });
    });
    fetchCurrentUser.mockResolvedValue({ role: "STUDENT" });

    await act(async () => render(<MemoryRouter><SearchPage /></MemoryRouter>));

    const tagBtn = await screen.findAllByText("Python");
    await act(async () => fireEvent.click(tagBtn[0])); // Select
    expect(httpClient.get).toHaveBeenCalledWith(expect.stringContaining("tags=Python"));

    await act(async () => fireEvent.click(tagBtn[0])); // Deselect
  });

  it("handles upvoting a quiz", async () => {
    httpClient.get.mockImplementation((url) => {
      if (url === "/tags/") return Promise.resolve({ data: [] });
      if (url.startsWith("/search/")) return Promise.resolve({ data: [{ id: 10, title: "Q1", tags: [], rating: 2 }] });
      return Promise.resolve({ data: [] });
    });
    httpClient.post.mockResolvedValue({ data: { rating: 3 } });
    fetchCurrentUser.mockResolvedValue({ role: "STUDENT" });

    await act(async () => render(<MemoryRouter><SearchPage /></MemoryRouter>));

    const upvoteBtn = document.querySelector(".upvote");
    await act(async () => fireEvent.click(upvoteBtn));

    expect(httpClient.post).toHaveBeenCalledWith("/quizzes/10/upvote/");
    await waitFor(() => expect(screen.getByText("3")).toBeInTheDocument());
  });

  it("navigates to quiz details for STUDENT", async () => {
    httpClient.get.mockImplementation((url) => {
      if (url.startsWith("/search/")) return Promise.resolve({ data: [{ id: 10, title: "Q1", tags: [], rating: 2 }] });
      return Promise.resolve({ data: [] });
    });
    fetchCurrentUser.mockResolvedValue({ role: "STUDENT" });

    await act(async () => render(<MemoryRouter><SearchPage /></MemoryRouter>));

    const card = screen.getByText("Q1");
    await act(async () => fireEvent.click(card));
    expect(mockNavigate).toHaveBeenCalledWith("/quiz/10");
  });

  it("creates game and navigates to lobby for TEACHER", async () => {
    httpClient.get.mockImplementation((url) => {
      if (url.startsWith("/search/")) return Promise.resolve({ data: [{ id: 10, title: "Q1", tags: [], rating: 2 }] });
      return Promise.resolve({ data: [] });
    });
    fetchCurrentUser.mockResolvedValue({ role: "TEACHER" });
    createGame.mockResolvedValue({ pin: "9999" });

    await act(async () => render(<MemoryRouter><SearchPage /></MemoryRouter>));

    const card = screen.getByText("Q1");
    await act(async () => fireEvent.click(card));

    await waitFor(() => {
      expect(createGame).toHaveBeenCalledWith(10);
      expect(mockNavigate).toHaveBeenCalledWith("/host/lobby/9999");
    });
  });

  it("handles createGame failure for TEACHER", async () => {
    httpClient.get.mockImplementation((url) => {
      if (url.startsWith("/search/")) return Promise.resolve({ data: [{ id: 10, title: "Q1", tags: [], rating: 2 }] });
      return Promise.resolve({ data: [] });
    });
    fetchCurrentUser.mockResolvedValue({ role: "TEACHER" });
    createGame.mockRejectedValue(new Error("Game failed"));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    await act(async () => render(<MemoryRouter><SearchPage /></MemoryRouter>));
    const card = screen.getByText("Q1");
    await act(async () => fireEvent.click(card));

    expect(mockNavigate).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});