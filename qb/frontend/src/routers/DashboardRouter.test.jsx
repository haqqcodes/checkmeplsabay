import { render, screen, waitFor } from "@testing-library/react";
import DashboardRouter from "./DashboardRouter";

jest.mock("../api/auth", () => ({
  fetchCurrentUser: jest.fn(),
}));

jest.mock("../api/httpClient", () => ({
  getStoredToken: jest.fn(),
}));

jest.mock("../pages/TeacherDashboardPage", () => () => (
  <div>Teacher Dashboard</div>
));

jest.mock("../pages/StudentDashboardPage", () => () => (
  <div>Student Dashboard</div>
));

const { fetchCurrentUser } = require("../api/auth");
const { getStoredToken } = require("../api/httpClient");

describe("DashboardRouter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders TeacherDashboardPage when role is TEACHER", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockResolvedValue({ role: "TEACHER" });

    render(<DashboardRouter />);

    await waitFor(() =>
      expect(screen.getByText("Teacher Dashboard")).toBeInTheDocument()
    );
  });

  test("renders StudentDashboardPage when role is STUDENT", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockResolvedValue({ role: "STUDENT" });

    render(<DashboardRouter />);

    await waitFor(() =>
      expect(screen.getByText("Student Dashboard")).toBeInTheDocument()
    );
  });

  test("renders Unknown role for unexpected role", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockResolvedValue({ role: "ADMIN" });

    render(<DashboardRouter />);

    await waitFor(() =>
      expect(screen.getByText("Unknown role")).toBeInTheDocument()
    );
  });

  test("renders nothing when no token exists", async () => {
    getStoredToken.mockReturnValue(null);

    render(<DashboardRouter />);

    await waitFor(() => {
      expect(screen.queryByText("Teacher Dashboard")).not.toBeInTheDocument();
      expect(screen.queryByText("Student Dashboard")).not.toBeInTheDocument();
    });
  });
});
