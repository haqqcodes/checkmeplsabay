import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useGameSocketContext } from "../../../context/GameSocketContext";
import { jwtDecode } from "jwt-decode";
import { getStoredToken } from "../../../api/httpClient";
import httpClient from "../../../api/httpClient";

export default function useGameControl(pin) {
  const navigate = useNavigate();
  const hostId = jwtDecode(getStoredToken())?.user_id;
  const { wsRef, setWsUrl, setOnMessage } = useGameSocketContext();

  const [question, setQuestion] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [gamePhase, setGamePhase] = useState("waiting");
  const [duration, setDuration] = useState(null);
  const [startTime, setStartTime] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [breakdown, setBreakdown] = useState({});
  const [questionType, setQuestionType] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [shouldAutoEnd, setShouldAutoEnd] = useState(false);

  const onMessageRef = useRef(null);

  function onMessage(msg) {
    if (msg.type === "joined_ack") {
      wsRef.current?.send(JSON.stringify({ type: "get_state" }));
    }

    if (msg.type === "state_sync") {
      setTotalPlayers(msg.participants?.length ?? 0);

      if (msg.state?.status === "question_ended") {
        setGamePhase("question_ended");
        setLeaderboard(msg.leaderboard ?? []);
        setBreakdown(msg.result_breakdown ?? {});
        setQuestionType(msg.question_type ?? null);
        setAnswers(msg.answers ?? []);
        setShouldAutoEnd(false);
      } else if (msg.state?.status === "active") {
        setGamePhase("question_active");

        if (msg.question) {
          setQuestion(msg.question);
          setQuestionIndex(msg.state.current_question_index);
          setTotalQuestions(msg.state.total_questions);
          setDuration(msg.state.time_limit);
          setStartTime(msg.state.start_time);
        }

        setShouldAutoEnd(false);
      } else {
        setGamePhase("waiting");
        setShouldAutoEnd(false);
      }
    }

    if (msg.type === "question_started") {
      setQuestion(msg.question);
      setQuestionIndex(msg.question_index);
      setTotalQuestions(msg.total_questions);
      setAnsweredCount(0);
      setDuration(msg.duration);
      setStartTime(msg.start_time);
      setTotalPlayers(msg.player_count ?? 0);
      setGamePhase("question_active");
      setShouldAutoEnd(true);
    }

    if (msg.type === "answer_count_update") {
      setAnsweredCount(msg.answered);
      setTotalPlayers(msg.total);
    }

    if (msg.type === "player_count_update") {
      setTotalPlayers(msg.count);
    }

    if (msg.type === "question_ended") {
      setGamePhase("question_ended");
      setLeaderboard(msg.leaderboard ?? []);
      setBreakdown(msg.result_breakdown ?? {});
      setQuestionType(msg.question_type ?? null);
      setAnswers(msg.answers ?? []);
      setShouldAutoEnd(false);
    }

    if (msg.type === "game_ended") {
      navigate(`/host/results/${pin}`, {
        state: { leaderboard: msg.final_leaderboard, pin }
      });
    }
  }

  useEffect(() => {
    onMessageRef.current = onMessage;
  });

  useEffect(() => {
    if (!pin) return;

    httpClient
      .get(`/games/${pin}/`)
      .then((res) => {
        if (!res.data || res.data.status === "finished") {
          navigate("/dashboard");
        }
      })
      .catch(() => navigate("/dashboard"));

    if (!hostId) return;

    setWsUrl(`/ws/host/${pin}/?uid=${hostId}`);
    setOnMessage(() => (msg) => onMessageRef.current?.(msg));
  }, [pin, hostId, navigate, setWsUrl, setOnMessage]);

  const sendEvent = (type) => {
    wsRef.current?.send(JSON.stringify({ type }));
  };

  console.log("GameControl render", {
  gamePhase,
  answeredCount,
  totalPlayers,
  duration,
  startTime,
  });

  return {
    question,
    questionIndex,
    totalQuestions,
    answeredCount,
    totalPlayers,
    gamePhase,
    duration,
    startTime,
    leaderboard,
    breakdown,
    questionType,
    answers,
    shouldAutoEnd,
    sendEvent,
  };
}