import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createGame } from "../hooks/games";
import httpClient, { getStoredToken } from "../api/httpClient";

export default function useTeacherDashboard() {
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [recentActivity, setRecentActivity] = useState([]);
  const [stats, setStats] = useState({
    total_quizzes: 0,
    public_quizzes: 0,
    private_quizzes: 0,
  });

  const [showHostPopup, setHostPopup] = useState(false);
  const [selectedQuizId, setSelectedQuizId] = useState(null);

  const filteredQuizzes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return quizzes;
    return quizzes.filter((quiz) =>
      (quiz.title || "").toLowerCase().includes(q)
    );
  }, [quizzes, search]);

  useEffect(() => {
    (async () => {
      const token = getStoredToken();
      if (!token) {
        navigate("/login");
        return;
      }
      await loadDashboard();
    })();
  }, [navigate]);

  async function loadDashboard() {
    setError("");
    setLoading(true);

    try {
      const res = await httpClient.get("/dashboard/teacher/");
      const data = res.data;

      setName(data.teacher?.display_name || "");
      setQuizzes(Array.isArray(data.quizzes) ? data.quizzes : []);
      setRecentActivity(
        Array.isArray(data.recent_activity) ? data.recent_activity : []
      );
      setStats(
        data.stats || {
          total_quizzes: 0,
          public_quizzes: 0,
          private_quizzes: 0,
        }
      );
    } catch (e) {
      if (e?.response?.status === 401 || e?.response?.status === 403) {
        navigate("/login");
        return;
      }
      setError(
        e?.response?.data?.detail || e?.message || "Failed to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleHostQuiz(quizId) {
    if (!quizId) {
      setError("No quiz selected.");
      return;
    }

    try {
      setBusyId(quizId);
      setError("");

      const data = await createGame(quizId);

      sessionStorage.setItem("hostPin", data.pin);
      sessionStorage.setItem("hostWsUrl", `/ws/host/${data.pin}/`);
      setHostPopup(false);
      setSelectedQuizId(null);
      navigate(`/host/lobby/${data.pin}`);
    } catch (e) {
      const data = e?.response?.data;

      if (data?.error === "You already have an active game" && data?.pin) {
        sessionStorage.setItem("hostPin", data.pin);
        sessionStorage.setItem("hostWsUrl", `/ws/host/${data.pin}/`);
        setHostPopup(false);
        setSelectedQuizId(null);
        navigate(`/host/lobby/${data.pin}`);
        return;
      }

      setError(
        data?.detail || data?.error || e?.message || "Failed to create game."
      );
    } finally {
      setBusyId(null);
    }
  }

  function handleRandomHostQuiz() {
    if (!quizzes.length) {
      setError("No quizzes available.");
      return;
    }

    const quizIds = quizzes.map((quiz) => quiz.id);
    const randomId = quizIds[Math.floor(Math.random() * quizIds.length)];
    handleHostQuiz(randomId);
  }

  async function removeQuiz(id) {
    const ok = window.confirm("Delete this quiz?");
    if (!ok) return;

    setError("");
    try {
      setBusyId(id);
      await httpClient.delete(`/quizzes/${id}/`);
      await loadDashboard();
    } catch (e) {
      setError(e?.response?.data?.detail || e?.message || "Delete failed.");
    } finally {
      setBusyId(null);
    }
  }

  function closeHostPopup() {
    setHostPopup(false);
    setSelectedQuizId(null);
  }

  return {
    navigate,
    quizzes,
    loading,
    busyId,
    error,
    search,
    setSearch,
    name,
    recentActivity,
    stats,
    filteredQuizzes,
    showHostPopup,
    setHostPopup,
    selectedQuizId,
    setSelectedQuizId,
    loadDashboard,
    handleHostQuiz,
    handleRandomHostQuiz,
    removeQuiz,
    closeHostPopup,
  };
}
