import { renderHook, act, waitFor } from "@testing-library/react";
import useAuthPage from "./useAuthPage";

jest.mock("../api/auth", () => ({
  login: jest.fn(),
  signup: jest.fn(),
  fetchCurrentUser: jest.fn(),
}));

jest.mock("../api/httpClient", () => ({
  getStoredToken: jest.fn(),
}));

import { login, signup, fetchCurrentUser } from "../api/auth";
import { getStoredToken } from "../api/httpClient";

describe("useAuthPage", () => {
  const navigate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    getStoredToken.mockReturnValue(null);
  });

  test("can submit login when username and password are filled", () => {
    const { result } = renderHook(() => useAuthPage(navigate));

    act(() => {
      result.current.updateField("username", "user1");
      result.current.updateField("password", "StrongPass1");
    });

    expect(result.current.canSubmit).toBe(true);
  });

  test("login success navigates by role", async () => {
    login.mockResolvedValue({});
    fetchCurrentUser.mockResolvedValue({ role: "TEACHER" });

    const { result } = renderHook(() => useAuthPage(navigate));

    act(() => {
      result.current.updateField("username", "user1");
      result.current.updateField("password", "StrongPass1");
    });

    await act(async () => {
      await result.current.handleLogin({ preventDefault: jest.fn() });
    });

    expect(login).toHaveBeenCalledWith("user1", "StrongPass1");
    expect(navigate).toHaveBeenCalledWith("/dashboard");
  });

  test("login failure sets error message", async () => {
    login.mockRejectedValue(new Error("Invalid username or password"));

    const { result } = renderHook(() => useAuthPage(navigate));

    act(() => {
      result.current.updateField("username", "user1");
      result.current.updateField("password", "wrong");
    });

    await act(async () => {
      await result.current.handleLogin({ preventDefault: jest.fn() });
    });

    expect(result.current.message).toBe("Invalid username or password");
  });

  test("signup success switches back to login mode", async () => {
    signup.mockResolvedValue({});

    const { result } = renderHook(() => useAuthPage(navigate));

    act(() => {
      result.current.switchMode("signup");
      result.current.updateField("email", "test@test.com");
      result.current.updateField("username", "user1");
      result.current.updateField("password", "StrongPass1");
      result.current.updateField("password2", "StrongPass1");
    });

    await act(async () => {
      await result.current.handleSignup({ preventDefault: jest.fn() });
    });

    expect(signup).toHaveBeenCalled();
    expect(result.current.mode).toBe("login");
    expect(result.current.message).toBe("Signup successful ✅ Now login.");
  });

  test("bootAuth redirects when token exists and current user is student", async () => {
    getStoredToken.mockReturnValue("token123");
    fetchCurrentUser.mockResolvedValue({ role: "STUDENT" });

    renderHook(() => useAuthPage(navigate));

    await waitFor(() => {
      expect(navigate).toHaveBeenCalledWith("/dashboard");
    });
  });
});
