export default function SignupForm({
  email,
  username,
  displayName,
  role,
  password,
  password2,
  loading,
  canSubmit,
  onEmailChange,
  onUsernameChange,
  onDisplayNameChange,
  onRoleChange,
  onPasswordChange,
  onPassword2Change,
  onSubmit,
}) {
  return (
    <form className="stack" onSubmit={onSubmit}>
      <div className="field">
        <label className="label">Email</label>
        <input
          className="input"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          autoComplete="email"
        />
      </div>

      <div className="field">
        <label className="label">Username</label>
        <input
          className="input"
          placeholder="Choose a username"
          value={username}
          onChange={(e) => onUsernameChange(e.target.value)}
          autoComplete="username"
        />
      </div>

      <div className="field">
        <label className="label">Role</label>
        <select
          className="select"
          value={role}
          onChange={(e) => onRoleChange(e.target.value)}
        >
          <option value="STUDENT">Student</option>
          <option value="TEACHER">Teacher</option>
        </select>
      </div>

      <div className="field">
        <label className="label">Display name </label>
        <input
          className="input"
          placeholder="Shown in the app"
          value={displayName}
          onChange={(e) => onDisplayNameChange(e.target.value)}
        />
      </div>

      <div className="field">
        <label className="label">Password</label>
        <input
          className="input"
          type="password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
          autoComplete="new-password"
        />
      </div>

      <div className="field">
        <label className="label">Confirm password</label>
        <input
          className="input"
          type="password"
          placeholder="Re-enter password"
          value={password2}
          onChange={(e) => onPassword2Change(e.target.value)}
          autoComplete="new-password"
        />
      </div>

      <button className="btn btn-primary" type="submit" disabled={!canSubmit}>
        {loading ? "Creating..." : "Create account"}
      </button>
    </form>
  );
}