jest.mock('axios', () => ({
  create: () => ({
    interceptors: {
      request: { use: jest.fn(), eject: jest.fn() },
      response: { use: jest.fn(), eject: jest.fn() }
    },
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn()
  })
}));

import httpClient from "./httpClient";
import { login, signup, fetchCurrentUser } from "./auth";

jest.mock("./httpClient", () => {
  const actual = jest.requireActual("./httpClient");
  return {
    __esModule: true,
    ...actual,
    default: { post: jest.fn(), get: jest.fn() },
    storeTokens: jest.fn(),
  };
});

const { storeTokens } = jest.requireMock("./httpClient");

describe("auth api", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("login returns data and stores tokens", async () => {
    httpClient.post.mockResolvedValue({ data: { access: "access123", refresh: "refresh123" } });
    const result = await login("user1", "StrongPass1");
    expect(storeTokens).toHaveBeenCalledWith({ access: "access123", refresh: "refresh123" });
    expect(result).toEqual({ access: "access123", refresh: "refresh123" });
  });

  test("login throws error if no data object", async () => {
    httpClient.post.mockRejectedValue(new Error("Network Error"));
    await expect(login("user1", "pass")).rejects.toThrow("Invalid username or password");
  });

  test("login throws detail error from object", async () => {
    httpClient.post.mockRejectedValue({ response: { data: { detail: "Custom auth error" } } });
    await expect(login("user1", "pass")).rejects.toThrow("Custom auth error");
  });

  test("login throws concatenated string from object", async () => {
    httpClient.post.mockRejectedValue({ response: { data: { username: ["Required"], password: ["Too short"] } } });
    await expect(login("user1", "pass")).rejects.toThrow("username: Required | password: Too short");
  });

  test("login throws fallback error if data is a string", async () => {
    httpClient.post.mockRejectedValue({ response: { data: "Plain text error" } });
    await expect(login("user1", "pass")).rejects.toThrow("Invalid username or password");
  });

  test("signup returns response data on success", async () => {
    httpClient.post.mockResolvedValue({ data: { id: 1, username: "user1" } });
    const payload = { email: "test@test.com" };
    const result = await signup(payload);
    expect(httpClient.post).toHaveBeenCalledWith("/auth/signup/", payload);
    expect(result).toEqual({ id: 1, username: "user1" });
  });

  test("signup throws formatted validation error", async () => {
    httpClient.post.mockRejectedValue({ response: { data: { email: ["Invalid"], password: ["Weak"] } } });
    await expect(signup({})).rejects.toThrow("email: Invalid | password: Weak");
  });

  test("signup throws standard detail if data is missing", async () => {
    httpClient.post.mockRejectedValue(new Error("General Error"));
    await expect(signup({})).rejects.toThrow("Signup failed");
  });

  test("signup throws standard detail if data is string", async () => {
    httpClient.post.mockRejectedValue({ response: { data: "Bad Request" } });
    await expect(signup({})).rejects.toThrow("Signup failed");
  });

  test("fetchCurrentUser returns user data", async () => {
    httpClient.get.mockResolvedValue({ data: { id: 1, role: "STUDENT" } });
    const result = await fetchCurrentUser();
    expect(result).toEqual({ id: 1, role: "STUDENT" });
  });

  test("fetchCurrentUser throws session expired error on failure", async () => {
    httpClient.get.mockRejectedValue(new Error("401 Unauthorized"));
    await expect(fetchCurrentUser()).rejects.toThrow("Session expired. Please log in again.");
  });
});