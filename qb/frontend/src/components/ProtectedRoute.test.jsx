import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import { getStoredToken } from "../api/httpClient";
import { fetchCurrentUser } from "../api/auth";

jest.mock("../api/httpClient", () => ({
  getStoredToken: jest.fn(),
}));

jest.mock("../api/auth", () => ({
  fetchCurrentUser: jest.fn(),
}));

const ProtectedContent = () => <div data-testid="protected-content">Secret Content</div>;
const LoginPage = () => <div data-testid="login-page">Login Page</div>;

function renderRoute() {
  return render(
    <MemoryRouter initialEntries={["/protected"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/protected"
          element={
            <ProtectedRoute>
              <ProtectedContent />
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("ProtectedRoute", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("redirects to login when no token exists", () => {
    getStoredToken.mockReturnValue(null);
    renderRoute();
    
    expect(screen.getByTestId("login-page")).toBeInTheDocument();
  });

  it("redirects to login when current user fetch fails", async () => {
    getStoredToken.mockReturnValue("fake-token");
    fetchCurrentUser.mockRejectedValue(new Error("Fetch failed"));

    renderRoute();

    await waitFor(() => {
      expect(screen.getByTestId("login-page")).toBeInTheDocument();
    });
  });

  it("renders children when user is successfully authenticated", async () => {
    getStoredToken.mockReturnValue("fake-token");
    fetchCurrentUser.mockResolvedValue({ id: 1, role: "STUDENT" });

    renderRoute();

    await waitFor(() => {
      expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    });
  });
});