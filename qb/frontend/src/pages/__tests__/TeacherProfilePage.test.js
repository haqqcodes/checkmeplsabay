import { render, screen, waitFor, fireEvent, act } from "@testing-library/react";
import TeacherProfile from "../TeacherProfilePage";
import { MemoryRouter } from "react-router-dom";
import httpClient from "../../api/httpClient";

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useParams: () => ({ id: "2" }),
}));

jest.mock("../../api/httpClient", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
  getStoredToken: jest.fn(),
  clearStoredTokens: jest.fn()
}));

describe("TeacherProfilePage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });
  
  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders teacher profile and hides add button if not teacher", async () => {
    httpClient.get.mockImplementation((url) => {
      if (url === "/teachers/2/stats/") return Promise.resolve({ data: { display_name: "Mrs. Apple", total_quizzes: 10 } });
      if (url === "/auth/me/") return Promise.resolve({ data: { role: "STUDENT", id: 1 } });
      return Promise.resolve({ data: {} });
    });

    await act(async () => {
      render(<MemoryRouter><TeacherProfile /></MemoryRouter>);
    });
    
    await waitFor(() => expect(screen.getByText("Mrs. Apple")).toBeInTheDocument());
    expect(screen.getByText("10")).toBeInTheDocument(); 
    expect(screen.queryByRole("button", { className: /add-button/ })).not.toBeInTheDocument();
  });

  it("shows add button for teachers and handles successful friend request", async () => {
    httpClient.get.mockImplementation((url) => {
      if (url === "/teachers/2/stats/") return Promise.resolve({ data: { display_name: "Mrs. Apple" } });
      if (url === "/auth/me/") return Promise.resolve({ data: { role: "TEACHER", id: 1 } });
      return Promise.resolve({ data: {} });
    });
    httpClient.post.mockResolvedValue({ data: { success: true } });

    await act(async () => {
      render(<MemoryRouter><TeacherProfile /></MemoryRouter>);
    });
    
    const addButton = await screen.findByRole("button", { className: /add-button/ });

    await act(async () => {
      fireEvent.click(addButton);
    });
    
    await waitFor(() => expect(httpClient.post).toHaveBeenCalledWith("/friends/request/2/"));
    await waitFor(() => expect(screen.getByText("Friend Request Sent")).toBeInTheDocument());
    expect(screen.getByText("Sent")).toBeInTheDocument(); 

    act(() => { jest.advanceTimersByTime(2500); });
  });

  it("handles friend request failure (no data returned)", async () => {
    httpClient.get.mockImplementation((url) => {
      if (url === "/teachers/2/stats/") return Promise.resolve({ data: {} });
      if (url === "/auth/me/") return Promise.resolve({ data: { role: "TEACHER", id: 1 } });
      return Promise.resolve({ data: {} });
    });
    httpClient.post.mockResolvedValue({ status: 400 });

    await act(async () => {
      render(<MemoryRouter><TeacherProfile /></MemoryRouter>);
    });

    const addButton = await screen.findByRole("button", { className: /add-button/ });

    await act(async () => {
      fireEvent.click(addButton);
    });
    
    await waitFor(() => expect(screen.getByText("Request failed")).toBeInTheDocument());
  });

  it("handles friend request network error", async () => {
    httpClient.get.mockImplementation((url) => {
      if (url === "/teachers/2/stats/") return Promise.resolve({ data: {} });
      if (url === "/auth/me/") return Promise.resolve({ data: { role: "TEACHER", id: 1 } });
      return Promise.resolve({ data: {} });
    });
    httpClient.post.mockRejectedValue({ response: { data: { detail: "Already sent" } } });

    await act(async () => {
      render(<MemoryRouter><TeacherProfile /></MemoryRouter>);
    });

    const addButton = await screen.findByRole("button", { className: /add-button/ });

    await act(async () => {
      fireEvent.click(addButton);
    });
    
    await waitFor(() => expect(screen.getByText("Already sent")).toBeInTheDocument());
  });

  it("handles failed user data fetch", async () => {
    httpClient.get.mockImplementation((url) => {
      if (url === "/auth/me/") return Promise.reject(new Error());
      if (url === "/teachers/2/stats/") return Promise.resolve({ data: {} });
      return Promise.resolve({ data: {} });
    });
    
    await act(async () => {
      render(<MemoryRouter><TeacherProfile /></MemoryRouter>);
    });
    
    await waitFor(() => expect(screen.getByText("Teacher")).toBeInTheDocument());
  });
});