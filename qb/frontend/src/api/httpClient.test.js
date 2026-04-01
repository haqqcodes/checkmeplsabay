jest.mock("axios", () => {
  const clients = [];

  return {
    create: jest.fn(() => {
      const client = {
        interceptors: {
          request: { use: jest.fn(), eject: jest.fn() },
          response: { use: jest.fn(), eject: jest.fn() },
        },
        get: jest.fn(),
        post: jest.fn(),
        put: jest.fn(),
        delete: jest.fn(),
        request: jest.fn(),
      };

      clients.push(client);
      return client;
    }),
    __mockClients: clients,
  };
});

import {
  addAuthHeader,
  handleAuthError,
  getStoredToken,
  getStoredRefreshToken,
  storeTokens,
  clearStoredTokens,
  refreshAccessToken,
} from "./httpClient";
import axios from "axios";

const [httpClient, refreshClient] = axios.__mockClients;

describe("httpClient token helpers", () => {
  beforeEach(() => {
    localStorage.clear();
    httpClient.request.mockReset();
    refreshClient.post.mockReset();
  });

  test("stores access and refresh tokens", () => {
    storeTokens({ access: "access123", refresh: "refresh123" });

    expect(getStoredToken()).toBe("access123");
    expect(getStoredRefreshToken()).toBe("refresh123");
  });

  test("clears stored tokens", () => {
    storeTokens({ access: "access123", refresh: "refresh123" });
    clearStoredTokens();

    expect(getStoredToken()).toBeNull();
    expect(getStoredRefreshToken()).toBeNull();
  });
});

describe("addAuthHeader", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("attaches Authorization header when token exists", () => {
    localStorage.setItem("token", "abc123");

    const config = addAuthHeader({ headers: {} });

    expect(config.headers.Authorization).toBe("Bearer abc123");
  });

  test("does not attach Authorization header when token is missing", () => {
    const config = addAuthHeader({ headers: {} });

    expect(config.headers.Authorization).toBeUndefined();
  });
});

describe("refreshAccessToken", () => {
  beforeEach(() => {
    localStorage.clear();
    refreshClient.post.mockReset();
  });

  test("refreshes the access token and keeps the stored refresh token", async () => {
    localStorage.setItem("refresh", "refresh123");
    refreshClient.post.mockResolvedValue({ data: { access: "new-access" } });

    const access = await refreshAccessToken();

    expect(refreshClient.post).toHaveBeenCalledWith("/auth/refresh/", {
      refresh: "refresh123",
    });
    expect(access).toBe("new-access");
    expect(getStoredToken()).toBe("new-access");
    expect(getStoredRefreshToken()).toBe("refresh123");
  });
});

describe("handleAuthError", () => {
  beforeEach(() => {
    localStorage.clear();
    httpClient.request.mockReset();
    refreshClient.post.mockReset();
  });

  test("retries a 401 request once after refreshing the token", async () => {
    localStorage.setItem("refresh", "refresh123");
    refreshClient.post.mockResolvedValue({ data: { access: "new-access" } });
    httpClient.request.mockResolvedValue({ data: { ok: true } });

    const originalRequest = { url: "/auth/me/", headers: {} };
    const response = await handleAuthError({
      config: originalRequest,
      response: { status: 401 },
    });

    expect(originalRequest._retry).toBe(true);
    expect(originalRequest.headers.Authorization).toBe("Bearer new-access");
    expect(httpClient.request).toHaveBeenCalledWith(originalRequest);
    expect(response).toEqual({ data: { ok: true } });
  });

  test("clears tokens when refresh fails", async () => {
    localStorage.setItem("token", "old-access");
    localStorage.setItem("refresh", "refresh123");
    refreshClient.post.mockRejectedValue(new Error("refresh failed"));

    await expect(
      handleAuthError({
        config: { url: "/auth/me/", headers: {} },
        response: { status: 401 },
      })
    ).rejects.toThrow("refresh failed");

    expect(getStoredToken()).toBeNull();
    expect(getStoredRefreshToken()).toBeNull();
  });
});
