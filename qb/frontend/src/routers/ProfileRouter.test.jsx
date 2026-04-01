import { render, screen, waitFor } from "@testing-library/react";
import ProfileRouter from "./ProfileRouter";

jest.mock("../api/auth", () => ({
  fetchCurrentUser: jest.fn(),
}));

jest.mock("../api/httpClient", () => ({
  getStoredToken: jest.fn(),
}));

jest.mock("../pages/TeacherProfilePage", () => ({ myProfileId }) => (
  <div>Teacher Profile {myProfileId}</div>
));

jest.mock("../pages/StudentProfile", () => ({ myProfileId }) => (
  <div>Student Profile {myProfileId}</div>
));

const { fetchCurrentUser } = require("../api/auth");
const { getStoredToken } = require("../api/httpClient");

describe("ProfileRouter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders TeacherProfilePage when role is TEACHER", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockResolvedValue({ role: "TEACHER", id: 5 });

    render(<ProfileRouter />);

    await waitFor(() =>
      expect(screen.getByText("Teacher Profile 5")).toBeInTheDocument()
    );
  });

  test("renders StudentProfile when role is STUDENT", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockResolvedValue({ role: "STUDENT", id: 8 });

    render(<ProfileRouter />);

    await waitFor(() =>
      expect(screen.getByText("Student Profile 8")).toBeInTheDocument()
    );
  });

  test("passes correct id as myProfileId prop", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockResolvedValue({ role: "TEACHER", id: 42 });

    render(<ProfileRouter />);

    await waitFor(() =>
      expect(screen.getByText("Teacher Profile 42")).toBeInTheDocument()
    );
  });

  test("renders Unknown role for unexpected role", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockResolvedValue({ role: "ADMIN", id: 1 });

    render(<ProfileRouter />);

    await waitFor(() =>
      expect(screen.getByText("Unknown role")).toBeInTheDocument()
    );
  });

  test("renders nothing when no token exists", async () => {
    getStoredToken.mockReturnValue(null);

    render(<ProfileRouter />);

    await waitFor(() => {
      expect(screen.queryByText(/Teacher Profile/)).not.toBeInTheDocument();
      expect(screen.queryByText(/Student Profile/)).not.toBeInTheDocument();
    });
  });

  test("renders unknown role when fetchCurrentUser fails", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockRejectedValue(new Error("Session expired"));

    render(<ProfileRouter />);

    await waitFor(() =>
      expect(screen.getByText("Unknown role")).toBeInTheDocument()
    );
  });
});