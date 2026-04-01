import httpClient, { storeTokens } from "./httpClient";

export async function login(username, password) {
  try {
    const res = await httpClient.post("/auth/login/", { username, password });
    storeTokens(res.data);
    return res.data;
  } catch (err) {
    throw new Error(parseError(err, "Invalid username or password"));
  }
}

export async function signup(payload) {
  try {
    const res = await httpClient.post("/auth/signup/", payload);
    return res.data;
  } catch (err) {
    throw new Error(formatSignupError(err));
  }
}

export async function fetchCurrentUser() {
  try {
    const res = await httpClient.get("/auth/me/");
    return res.data;
  } catch {
    throw new Error("Session expired. Please log in again.");
  }
}

function formatSignupError(err) {
  const data = err?.response?.data;
  if (!data || typeof data !== "object") return readDetail(err, "Signup failed");
  return Object.entries(data).map(joinFieldErrors).join(" | ");
}

function joinFieldErrors([field, errors]) {
  return `${field}: ${errors.join(", ")}`;
}

function readDetail(err, fallback) {
  return err?.response?.data?.detail || fallback;
}

function parseError(err, fallback = "Something went wrong") {
  const data = err?.response?.data;

  if (!data) return fallback;

  // Django simplejwt or DRF style
  if (typeof data === "object") {
    if (data.detail) return data.detail;

    // field errors (signup)
    return Object.entries(data)
      .map(([field, errors]) => `${field}: ${errors.join(", ")}`)
      .join(" | ");
  }

  return fallback;
}