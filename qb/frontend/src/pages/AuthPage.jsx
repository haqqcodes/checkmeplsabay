import React from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer";
import AuthTabs from "../components/auth/AuthTabs";
import AuthHeader from "../components/auth/AuthHeader";
import AuthMessage from "../components/auth/AuthMessage";
import LoginForm from "../components/auth/LoginForm";
import SignupForm from "../components/auth/SignUpForm";
import useAuthPage from "../hooks/useAuthPage";

function AuthPage() {
  const navigate = useNavigate();
  const {
    mode,
    form,
    message,
    loading,
    canSubmit,
    updateField,
    switchMode,
    handleLogin,
    handleSignup,
  } = useAuthPage(navigate);

  return (
    <div className="home-page">
      <Navbar />
      <main className="home-main">
        <div className="container">
          <div className="auth-shell">
            <div className="card auth-card stack">
              <AuthHeader mode={mode} />
              <AuthTabs mode={mode} onChange={switchMode} />

              {mode === "login" ? (
                <LoginForm
                  username={form.username}
                  password={form.password}
                  loading={loading}
                  canSubmit={canSubmit}
                  onUsernameChange={(v) => updateField("username", v)}
                  onPasswordChange={(v) => updateField("password", v)}
                  onSubmit={handleLogin}
                  onGuest={() => navigate("/join")}
                />
              ) : (
                <SignupForm
                  email={form.email}
                  username={form.username}
                  displayName={form.displayName}
                  role={form.role}
                  password={form.password}
                  password2={form.password2}
                  loading={loading}
                  canSubmit={canSubmit}
                  onEmailChange={(v) => updateField("email", v)}
                  onUsernameChange={(v) => updateField("username", v)}
                  onDisplayNameChange={(v) => updateField("displayName", v)}
                  onRoleChange={(v) => updateField("role", v)}
                  onPasswordChange={(v) => updateField("password", v)}
                  onPassword2Change={(v) => updateField("password2", v)}
                  onSubmit={handleSignup}
                />
              )}

              <AuthMessage message={message} />
              <div className="footnote"></div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default AuthPage;