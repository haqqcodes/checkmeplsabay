import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useGameSocketContext } from "../../../context/GameSocketContext";
import httpClient from "../../../api/httpClient";
import useSocketMessage from "../../../hooks/useSocketMessage";
import useHostDisconnect from "./useHostDisconnect";

export default function usePlayerGame(pin) {
  const navigate = useNavigate();
  const { wsRef } = useGameSocketContext();
  const [gameStatus, setGameStatus] = useState("waiting");
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [duration, setDuration] = useState(null);
  const [startTime, setStartTime] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [breakdown, setBreakdown] = useState({});
  const [questionType, setQuestionType] = useState(null);
  const [answers, setAnswers] = useState([]);
  const { hostDisconnected, countdown, onHostLeft, onHostJoined } = useHostDisconnect();

  function onMessage(msg) {
    switch (msg.type) {
      case "game_started":
        setGameStatus("question");
        break;
      case "question_started":
        setCurrentQuestion(msg.question);
        setDuration(msg.duration);
        setStartTime(msg.start_time);
        setGameStatus("question");
        break;
      case "question_ended":
        setGameStatus("question_ended");
        setLeaderboard(msg.leaderboard);
        setBreakdown(msg.result_breakdown ?? {});
        setQuestionType(msg.question_type ?? null);
        setAnswers(msg.answers ?? []);
        break;
      case "game_ended":
        const participantId = sessionStorage.getItem('participantId');
        const rank = msg.final_leaderboard?.findIndex(p => String(p.id) === String(participantId)) + 1;
        const score = msg.final_leaderboard?.find(p => String(p.id) === String(participantId))?.score ?? 0;
        onHostJoined();
        navigate(`/game/results/${pin}`, {
          state: { rank, score, total: msg.final_leaderboard?.length }
        });
        break;
      case "joined_ack":
        wsRef.current?.send(JSON.stringify({ type: "get_state" }));
        break;
      case "state_sync":
        if (!msg.state) break;
        if (msg.state.status === "question_ended") {
          setGameStatus("question_ended");
          setLeaderboard(msg.leaderboard ?? []);
          setBreakdown(msg.result_breakdown ?? {});
          setQuestionType(msg.question_type ?? null);
          setAnswers(msg.answers ?? []);
        } else if (msg.state.status === "active") {  // ✅ removed || msg.question
          setCurrentQuestion(msg.question);
          setDuration(msg.state.time_limit);
          setStartTime(msg.state.start_time);
          setGameStatus("question");
        } else if (msg.state.status === "waiting") {
          setGameStatus("waiting");
        }
        break;
      case "host_left":
        onHostLeft();
        break;
      case "host_joined":
        onHostJoined();
        break;
      case "game_closed":
        navigate("/");
        break;
    }
  }

  useSocketMessage(onMessage);

  useEffect(() => {
    if (!pin) return;
    httpClient.get(`/games/${pin}/`).then(res => {
      if (!res.data || res.data.status === "finished") {
        sessionStorage.removeItem('wsUrl');
        navigate("/join");
      }
    }).catch(() => navigate("/join"));
  }, [pin]);

  const submitAnswer = (answerIds) => {
    wsRef.current?.send(JSON.stringify({ type: "answer", answer: answerIds }));
  };

  return {
    gameStatus, currentQuestion, duration, startTime,
    hostDisconnected, countdown, leaderboard,
    breakdown, questionType, answers, submitAnswer,
  };
}