import { useState, useEffect } from "react";
import httpClient from "../api/httpClient";

export function useStudentDashboard(currentPage) {
  const [stats, setStats] = useState({ total_attempts: 0, average_score: 0 });
  const [attempts, setAttempts] = useState([]);
  const [allAttempts, setAllAttempts] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [friendsQuizzes, setFriendsQuizzes] = useState([]);
  const [paginationInfo, setPaginationInfo] = useState({ total_pages: 1 });
  const [leaderboard, setLeaderboard] = useState([]);
  const [error, setError] = useState("");

  

  useEffect(() => {
    httpClient.get(`/dashboard/student/?page=${currentPage}`)
      .then((res) => {
        const data = res.data || {};
        setStats(data.stats || { total_attempts: 0, average_score: 0 });
        setAttempts(Array.isArray(data.attempted_quizzes) ? data.attempted_quizzes : []);
        const recommended = data.recommended;
        setQuizzes(Array.isArray(recommended?.rec_quizzes) ? recommended.rec_quizzes : []);
        setPaginationInfo({ total_pages: recommended?.total_pages || 1 });
        setFriendsQuizzes(Array.isArray(data.friends_quizzes) ? data.friends_quizzes : []);
      })
      .catch((e) => setError(e?.response?.data?.detail || e?.message || "Failed to load dashboard."));

        httpClient.get("/leaderboard/friends/")
          .then((res) => setLeaderboard(Array.isArray(res.data?.results) ? res.data.results : []))
          .catch(() => setLeaderboard([]));
      }, [currentPage]);

     const updateRating = (quizId, newRating) => {
      const updateList = (list) =>
        list.map((q) => q.id === quizId ? { ...q, rating: newRating } : q);
      const updateAttemptList = (list) =>
        list.map((a) => a.quiz_id === quizId ? { ...a, rating: newRating } : a);

      setQuizzes(updateList);
      setFriendsQuizzes(updateList);
      setAttempts(updateAttemptList);
      setAllAttempts(updateAttemptList);
      }
      const handleVote = (quizId, type) => {
        httpClient.post(`/quizzes/${quizId}/${type}/`)
          .then((res) => updateRating(quizId, res.data.rating));
      };

      const openAllAttemptsModal = () => {
        return httpClient.get("/dashboard/student/recent/")
          .then((res) => {
            const data = res.data || {};
            setAllAttempts(Array.isArray(data.attempted_quizzes) ? data.attempted_quizzes : []);
          })
          .catch((e) => setError(e?.response?.data?.detail || e?.message || "Failed to load attempts."));
      };

  return { stats, attempts, allAttempts, quizzes, friendsQuizzes, paginationInfo, leaderboard, error, setError, handleVote, openAllAttemptsModal};
}