import { useCallback, useEffect, useState } from "react";
import { createQuiz, getQuiz, updateQuiz } from "../../api/quizzes";
import { clearStoredTokens, getStoredToken } from "../../api/httpClient";
import { createBlankQuiz, QUESTION_CREATORS } from "./constants";
import {
  formatApiError,
  moveQuestionByOffset,
  normalizeLoadedQuiz,
  patchQuestionAtIndex,
  removeQuestionAtIndex,
} from "./helpers";

function getSaveSuccessMessage(id, created) {
  return id ? `Updated quiz #${id} ✅` : `Created quiz #${created.id} ✅`;
}

function useQuizMetaActions(setQuiz) {
  const setQuizField = useCallback((field, value) => {
    setQuiz((prev) => ({ ...prev, [field]: value }));
  }, [setQuiz]);

  const toggleTag = useCallback((tag) => {
    setQuiz((prev) => {
      const hasTag = prev.tags.includes(tag);
      const tags = hasTag ? prev.tags.filter((item) => item !== tag) : [...prev.tags, tag];
      return { ...prev, tags };
    });
  }, [setQuiz]);

  return { setQuizField, toggleTag };
}

function useQuizQuestionActions(setQuiz) {
  const addQuestion = useCallback((questionType) => {
    const makeQuestion = QUESTION_CREATORS[questionType];
    if (!makeQuestion) return;
    setQuiz((prev) => ({ ...prev, questions_payload: [...prev.questions_payload, makeQuestion()] }));
  }, [setQuiz]);

  const updateQuestion = useCallback((index, patch) => {
    setQuiz((prev) => ({ ...prev, questions_payload: patchQuestionAtIndex(prev.questions_payload, index, patch) }));
  }, [setQuiz]);

  const removeQuestion = useCallback((index) => {
    setQuiz((prev) => ({ ...prev, questions_payload: removeQuestionAtIndex(prev.questions_payload, index) }));
  }, [setQuiz]);

  const moveQuestion = useCallback((index, direction) => {
    setQuiz((prev) => ({ ...prev, questions_payload: moveQuestionByOffset(prev.questions_payload, index, direction) }));
  }, [setQuiz]);

  return { addQuestion, updateQuestion, removeQuestion, moveQuestion };
}

async function loadQuizData(id, setQuiz, setErr, setLoading) {
  try {
    const data = await getQuiz(id);
    setQuiz(normalizeLoadedQuiz(data, createBlankQuiz));
  } catch (error) {
    const detail = error?.response?.data?.detail;
    setErr(detail || error?.message || "Failed to load quiz for editing.");
  } finally {
    setLoading(false);
  }
}

function useQuizLoader({ id, nav, setQuiz, setErr, setLoading }) {
  const loadQuiz = useCallback(
    async (quizId) => loadQuizData(quizId, setQuiz, setErr, setLoading),
    [setErr, setLoading, setQuiz]
  );

  useEffect(() => {
    if (!getStoredToken()) {
      nav("/login");
      return;
    }
    if (id) return void loadQuiz(id);
    setLoading(false);
  }, [id, loadQuiz, nav, setLoading]);
}

function useQuizSubmit({ id, nav, quiz, setMsg, setErr }) {
  const handleAuthFailure = useCallback(() => {
    clearStoredTokens();
    nav("/login");
  }, [nav]);

  return useCallback(async (event) => {
    event.preventDefault();
    setMsg("");
    setErr("");
    if (!quiz.questions_payload.length) return setErr("At least one question is required.");
    if (!getStoredToken()) return nav("/login");

    try {
      if (id) await updateQuiz(id, quiz);
      const created = id ? { id } : await createQuiz(quiz);
      setMsg(getSaveSuccessMessage(id, created));
      nav("/dashboard");
    } catch (error) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) return handleAuthFailure();
      setErr(formatApiError(error?.response?.data) || error?.message || "Failed to save quiz.");
    }
  }, [handleAuthFailure, id, nav, quiz, setErr, setMsg]);
}

export function useQuizBuilder({ id, nav }) {
  const [quiz, setQuiz] = useState(createBlankQuiz);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(Boolean(id));

  const metaActions = useQuizMetaActions(setQuiz);
  const questionActions = useQuizQuestionActions(setQuiz);
  useQuizLoader({ id, nav, setQuiz, setErr, setLoading });

  const submitQuiz = useQuizSubmit({ id, nav, quiz, setMsg, setErr });
  return { quiz, msg, err, loading, submitQuiz, ...metaActions, ...questionActions };
}
