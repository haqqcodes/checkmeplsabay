export default function AuthMessage({ message }) {
  if (!message) return null;

  const type = message.includes("✅") ? "success" : "error";

  return <div className={`notice ${type}`}>{message}</div>;
}