import { useEffect, useMemo, useState } from "react";
import { fetchCurrentUser, login, signup } from "../api/auth";
import { getStoredToken } from "../api/httpClient";

const initialForm = {
  username: "",
  password: "",
  email: "",
  displayName: "",
  password2: "",
  role: "STUDENT",
};

export default function useAuthPage(navigate) {
  const [mode, setMode] = useState("login");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    bootAuth(navigate);
  }, [navigate]);

  const canSubmit = useMemo(() => {
    return mode === "login"
      ? canLogin(form, loading)
      : canSignup(form, loading);
  }, [form, loading, mode]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setMessage("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    await submitLogin(form, navigate, setLoading, setMessage);
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    const ok = await submitSignup(form, setLoading, setMessage);
    if (ok) setMode("login");
  };

  return {
    mode,
    form,
    message,
    loading,
    canSubmit,
    updateField,
    switchMode,
    handleLogin,
    handleSignup,
  };
}

function canLogin(form, loading) {
  if (loading) return false;
  return form.username.trim() && form.password.length > 0;
}

function canSignup(form, loading) {
  if (loading) return false;
  return (
    form.email.trim() &&
    form.username.trim() &&
    form.displayName.trim() &&   
    form.password.length > 0 &&
    form.password2.length > 0 &&
    form.password === form.password2
  );
}

function routeForRole(role) {
  return "/dashboard";
}

async function bootAuth(navigate) {
  if (!getStoredToken()) return;

  try {
    const me = await fetchCurrentUser();
    navigate(routeForRole(me.role));
  } catch {
    return;
  }
}

async function submitLogin(form, navigate, setLoading, setMessage) {
  setMessage("");
  setLoading(true);

  try {
    await login(form.username, form.password);
    const me = await fetchCurrentUser();
    navigate(routeForRole(me.role));
  } catch (err) {
    setMessage(err.message);
  } finally {
    setLoading(false);
  }
}

async function submitSignup(form, setLoading, setMessage) {
  setMessage("");
  setLoading(true);

  if (!form.displayName.trim()) {
    setMessage("Display name is required");
    setLoading(false);
    return false;
}

  try {
    await signup(makeSignupPayload(form));
    setMessage("Signup successful ✅ Now login.");
    return true;
  } catch (err) {
    setMessage(
      err?.response?.data?.display_name ||
      err?.response?.data?.detail ||
      err.message ||
      "Signup failed"
    );
    return false;
  } finally {
    setLoading(false);
  }
}

function makeSignupPayload(form) {
  return {
    email: form.email,
    username: form.username,
    display_name: form.displayName,
    role: form.role,
    password: form.password,
    password2: form.password2,
  };
}
