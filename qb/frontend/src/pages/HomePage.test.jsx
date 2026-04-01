import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import HomePage from "./HomePage";
import { fetchCurrentUser } from "../api/auth";
import { clearStoredTokens, getStoredToken } from "../api/httpClient";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  MemoryRouter: ({ children }) => children,
  useNavigate: () => mockNavigate,
}));

jest.mock("../components/Navbar/Navbar", () => () => <div>Navbar</div>);
jest.mock("../components/Footer", () => () => <div>Footer</div>);

jest.mock("../api/auth", () => ({
  fetchCurrentUser: jest.fn(),
}));

jest.mock("../api/httpClient", () => ({
  clearStoredTokens: jest.fn(),
  getStoredToken: jest.fn(),
}));

describe("HomePage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders core home page content", () => {
    render(<HomePage />);

    expect(screen.getByText("Live CS quizzes for real exam practice")).toBeInTheDocument();
    expect(
      screen.getByText(/Practise Python, data structures, logic, networking and algorithm thinking/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Get started" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Join quiz" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Teacher login" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Student login" })).toBeInTheDocument();
  });

  test("navigates to login when Get started is clicked", () => {
    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Get started" }));

    expect(mockNavigate).toHaveBeenCalledWith("/login");
  });

  test("navigates to join when Join quiz is clicked", () => {
    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Join quiz" }));

    expect(mockNavigate).toHaveBeenCalledWith("/join");
  });

  test("teacher login navigates to dashboard when teacher token is valid", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockResolvedValue({ role: "TEACHER" });

    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Teacher login" }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
    });
  });

  test("student login navigates to dashboard when student token is valid", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockResolvedValue({ role: "STUDENT" });

    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Student login" }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
    });
  });

  test("login clears tokens and goes to login when token is missing", async () => {
    getStoredToken.mockReturnValue(null);

    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Teacher login" }));

    await waitFor(() => {
      expect(clearStoredTokens).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith("/login");
    });
  });

  test("login clears tokens and goes to login when current user fetch fails", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockRejectedValue(new Error("Unauthorized"));

    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Student login" }));

    await waitFor(() => {
      expect(clearStoredTokens).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith("/login");
    });
  });

  test("login clears tokens and goes to login for unknown role", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockResolvedValue({ role: "ADMIN" });

    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Teacher login" }));

    await waitFor(() => {
      expect(clearStoredTokens).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith("/login");
    });
  });
});