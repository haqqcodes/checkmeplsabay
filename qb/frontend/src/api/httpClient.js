import axios from "axios";

const httpClient = axios.create({
  baseURL: process.env.REACT_APP_API_BASE || "/api",
});
const refreshClient = axios.create({
  baseURL: process.env.REACT_APP_API_BASE || "/api",
});

httpClient.interceptors.request.use(addAuthHeader);
httpClient.interceptors.response.use(
  (response) => response,
  handleAuthError
);

export function addAuthHeader(config) {
  const token = getStoredToken();
  if (!token) return config;
  config.headers = config.headers || {};
  config.headers.Authorization = `Bearer ${token}`;
  return config;
}

export function getStoredToken() {
  return localStorage.getItem("token");
}

export function getStoredRefreshToken() {
  return localStorage.getItem("refresh");
}

export function storeTokens({ access, refresh }) {
  if (access !== undefined) {
    localStorage.setItem("token", access);
  }
  if (refresh !== undefined) {
    localStorage.setItem("refresh", refresh);
  }
}

export function clearStoredTokens() {
  localStorage.removeItem("token");
  localStorage.removeItem("refresh");
}

export async function refreshAccessToken() {
  const refresh = getStoredRefreshToken();

  if (!refresh) {
    throw new Error("No refresh token available");
  }

  const response = await refreshClient.post("/auth/refresh/", { refresh });
  const access = response?.data?.access;

  if (!access) {
    throw new Error("Refresh did not return an access token");
  }

  storeTokens({ access, refresh });
  return access;
}

export async function handleAuthError(error) {
  const originalRequest = error?.config;
  const status = error?.response?.status;
  const isRefreshRequest = originalRequest?.url?.includes("/auth/refresh/");

  if (status !== 401 || !originalRequest || originalRequest._retry || isRefreshRequest) {
    return Promise.reject(error);
  }

  if (!getStoredRefreshToken()) {
    clearStoredTokens();
    return Promise.reject(error);
  }

  originalRequest._retry = true;

  try {
    const access = await refreshAccessToken();
    originalRequest.headers = originalRequest.headers || {};
    originalRequest.headers.Authorization = `Bearer ${access}`;
    return httpClient.request(originalRequest);
  } catch (refreshError) {
    clearStoredTokens();
    return Promise.reject(refreshError);
  }
}

export default httpClient;
