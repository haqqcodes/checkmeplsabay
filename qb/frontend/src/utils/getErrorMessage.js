export function getErrorMessage(error, fallback = "Something went wrong.") {
  const data = error?.response?.data;
  const flat = flattenErrors(data);
  if (flat) return flat;
  if (typeof data?.detail === "string") return data.detail;
  if (typeof data?.error === "string") return data.error;
  if (typeof error?.message === "string" && error.message.trim()) return error.message;
  return fallback;
}

function flattenErrors(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return "";
  return Object.entries(data).map(formatEntry).filter(Boolean).join(" | ");
}

function formatEntry([key, value]) {
  if (!Array.isArray(value)) return "";
  return `${key}: ${value.join(", ")}`;
}