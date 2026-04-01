export default function LoginForm({
  username,
  password,
  loading,
  canSubmit,
  onUsernameChange,
  onPasswordChange,
  onSubmit,
  onGuest,
}) {
  return (
    <form className="stack" onSubmit={onSubmit}>
      <div className="field">
        <label className="label">Username</label>
        <input
          className="input"
          placeholder="e.g. yousefomer"
          value={username}
          onChange={(e) => onUsernameChange(e.target.value)}
          autoComplete="username"
        />
      </div>

      <div className="field">
        <label className="label">Password</label>
        <input
          className="input"
          type="password"
          placeholder="Your password"
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
          autoComplete="current-password"
        />
      </div>

      <button className="btn btn-primary" type="submit" disabled={!canSubmit}>
        {loading ? "Logging in..." : "Login"}
      </button>

      <button className="btn btn-ghost" type="button" onClick={onGuest}>
        Continue as guest
      </button>
    </form>
  );
}