export default function AuthTabs({ mode, onChange }) {
  return (
    <div className="tabs">
      <button
        className={`tab ${mode === "login" ? "active" : ""}`}
        onClick={() => onChange("login")}
        type="button"
      >
        Login
      </button>

      <button
        className={`tab ${mode === "signup" ? "active" : ""}`}
        onClick={() => onChange("signup")}
        type="button"
      >
        Signup
      </button>
    </div>
  );
}