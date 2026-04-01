import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import { fetchCurrentUser } from "../../api/auth";
import { clearStoredTokens, getStoredToken } from "../../api/httpClient";

const mockNavigate = jest.fn();

jest.mock("../../api/auth", () => ({ fetchCurrentUser: jest.fn() }));
jest.mock("../../api/httpClient", () => ({
  clearStoredTokens: jest.fn(),
  getStoredToken: jest.fn(),
}));
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

const STUDENT = { id: 8, role: "STUDENT", username: "student1" };
const TEACHER = { id: 5, role: "TEACHER", username: "teacher1" };

function renderNavbar() {
  return render(<MemoryRouter><Navbar /></MemoryRouter>);
}

describe("Navbar", () => {
  beforeEach(() => jest.clearAllMocks());

  test("always renders brand link", () => {
    getStoredToken.mockReturnValue(null);
    renderNavbar();
    expect(screen.getByRole("link", { name: /eduPoll/i })).toBeInTheDocument();
  });

  test("renders no action buttons when there is no token", () => {
    getStoredToken.mockReturnValue(null);
    renderNavbar();
    expect(fetchCurrentUser).not.toHaveBeenCalled();
    expect(screen.queryByLabelText("Dashboard")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Logout")).not.toBeInTheDocument();
  });

  test("renders no action buttons when user fetch fails", async () => {
    getStoredToken.mockReturnValue("token");
    fetchCurrentUser.mockRejectedValue(new Error("failed"));
    renderNavbar();
    await waitFor(() => expect(fetchCurrentUser).toHaveBeenCalled());
    expect(screen.queryByLabelText("Dashboard")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Logout")).not.toBeInTheDocument();
  });

  describe("teacher", () => {
    beforeEach(() => {
      getStoredToken.mockReturnValue("token");
      fetchCurrentUser.mockResolvedValue(TEACHER);
    });

    test("renders all navigation buttons", async () => {
      renderNavbar();
      expect(await screen.findByLabelText("Dashboard")).toBeInTheDocument();
      expect(screen.getByLabelText("Global Leaderboard")).toBeInTheDocument();
      expect(screen.getByLabelText("Social Center")).toBeInTheDocument();
      expect(screen.getByLabelText("Profile")).toBeInTheDocument();
      expect(screen.getByLabelText("Logout")).toBeInTheDocument();
    });

    test("dashboard navigates correctly", async () => {
      renderNavbar();
      fireEvent.click(await screen.findByLabelText("Dashboard"));
      expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
    });

    test("profile navigates to teacher profile", async () => {
      renderNavbar();
      fireEvent.click(await screen.findByLabelText("Profile"));
      expect(mockNavigate).toHaveBeenCalledWith("/profile");
    });
  });

  describe("student", () => {
    beforeEach(() => {
      getStoredToken.mockReturnValue("token");
      fetchCurrentUser.mockResolvedValue(STUDENT);
    });

    test("renders all navigation buttons", async () => {
      renderNavbar();
      expect(await screen.findByLabelText("Dashboard")).toBeInTheDocument();
      expect(screen.getByLabelText("Global Leaderboard")).toBeInTheDocument();
      expect(screen.getByLabelText("Social Center")).toBeInTheDocument();
      expect(screen.getByLabelText("Search")).toBeInTheDocument();
      expect(screen.getByLabelText("Profile")).toBeInTheDocument();
      expect(screen.getByLabelText("Logout")).toBeInTheDocument();
    });

    test("search navigates correctly", async () => {
      renderNavbar();
      fireEvent.click(await screen.findByLabelText("Search"));
      expect(mockNavigate).toHaveBeenCalledWith("/search");
    });

    test("profile navigates to student profile", async () => {
      renderNavbar();
      fireEvent.click(await screen.findByLabelText("Profile"));
      expect(mockNavigate).toHaveBeenCalledWith("/profile");
    });
  });

  test("logout clears tokens and navigates to login", async () => {
    getStoredToken.mockReturnValue("token");
    fetchCurrentUser.mockResolvedValue(STUDENT);
    renderNavbar();
    fireEvent.click(await screen.findByLabelText("Logout"));
    expect(clearStoredTokens).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith("/login");
  });
});