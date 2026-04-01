import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getPublicQuizAttemptHistory,
  getPreviousPublicQuizAttemptResult,
  getPublicQuizForAttempt,
  submitPublicQuizAttempt,
} from "../../api/nonLiveQuizzes";
import httpClient from "../../api/httpClient";
import {
  buildAttemptPayload,
  countAnsweredQuestions,
  getQuestionKey,
  getSelectionLimit,
  normalizeSelectedIds,
} from "../../utils/nonLiveQuiz";

async function savePublicQuizAttemptProgress(quizId, payload) {
  const response = await httpClient.post(
    `/public-quizzes/${quizId}/attempt/save/`,
    payload
  );
  return response.data;
}

function usePrimaryAttemptState() {
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  return {
    quiz,
    loading,
    error,
    currentIndex,
    answers,
    submitting,
    result,
    setQuiz,
    setLoading,
    setError,
    setCurrentIndex,
    setAnswers,
    setSubmitting,
    setResult,
  };
}

function useReviewAttemptState() {
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [dragIndex, setDragIndex] = useState(null);
  const [showAttempts, setShowAttempts] = useState(false);
  const [attemptHistory, setAttemptHistory] = useState(null);
  const [attemptsLoading, setAttemptsLoading] = useState(false);
  const [attemptsError, setAttemptsError] = useState("");

  return {
    reviewMode,
    reviewIndex,
    dragIndex,
    showAttempts,
    attemptHistory,
    attemptsLoading,
    attemptsError,
    setReviewMode,
    setReviewIndex,
    setDragIndex,
    setShowAttempts,
    setAttemptHistory,
    setAttemptsLoading,
    setAttemptsError,
  };
}

function resetReviewAndAttempts(review) {
  review.setReviewMode(false);
  review.setReviewIndex(0);
  review.setShowAttempts(false);
  review.setAttemptHistory(null);
  review.setAttemptsError("");
}

function getLoadErrorMessage(error) {
  return error?.response?.data?.detail || error?.message || "Failed to load quiz.";
}

function beginAttemptLoad(setLoading, setError) {
  setLoading(true);
  setError("");
}

function handleAttemptLoadFailure(error, setQuiz, setResult, setError) {
  setQuiz(null);
  setResult(null);
  setError(getLoadErrorMessage(error));
}

function applyLoadedAttemptData(data, primary, review) {
  if (!data.quizData && !data.attemptResult) {
    primary.setQuiz(null);
    primary.setResult(null);
    primary.setError("Quiz not found.");
    return;
  }

  primary.setQuiz(data.quizData);
  primary.setResult(data.attemptResult);
  primary.setCurrentIndex(0);
  resetReviewAndAttempts(review);
}

async function fetchQuizLifecycleData(quizId, attemptId) {
  const quizPromise = attemptId
    ? getPublicQuizForAttempt(quizId).catch(() => null)
    : getPublicQuizForAttempt(quizId);
  const attemptPromise = attemptId
    ? getPreviousPublicQuizAttemptResult(quizId, attemptId)
    : Promise.resolve(null);

  const [quizData, attemptResult] = await Promise.all([quizPromise, attemptPromise]);
  return { quizData, attemptResult };
}

function useAttemptLoader(quizId, attemptId, setLoading, setError, setQuiz, setResult, setCurrentIndex, setReviewMode, setReviewIndex, setShowAttempts, setAttemptHistory, setAttemptsError) {
  useEffect(() => runAttemptLoadLifecycle(
    quizId,
    attemptId,
    setLoading,
    setError,
    setQuiz,
    setResult,
    setCurrentIndex,
    setReviewMode,
    setReviewIndex,
    setShowAttempts,
    setAttemptHistory,
    setAttemptsError
  ), [attemptId, quizId, setAttemptHistory, setAttemptsError, setCurrentIndex, setError, setLoading, setQuiz, setResult, setReviewIndex, setReviewMode, setShowAttempts]);
}

function runAttemptLoadLifecycle(quizId, attemptId, setLoading, setError, setQuiz, setResult, setCurrentIndex, setReviewMode, setReviewIndex, setShowAttempts, setAttemptHistory, setAttemptsError) {
  let cancelled = false;
  const primary = { setQuiz, setResult, setCurrentIndex, setError };
  const review = { setReviewMode, setReviewIndex, setShowAttempts, setAttemptHistory, setAttemptsError };
  const complete = () => !cancelled && setLoading(false);

  beginAttemptLoad(setLoading, setError);
  fetchQuizLifecycleData(quizId, attemptId)
    .then((data) => !cancelled && applyLoadedAttemptData(data, primary, review))
    .catch((error) => !cancelled && handleAttemptLoadFailure(error, setQuiz, setResult, setError))
    .finally(complete);

  return () => { cancelled = true; };
}

function useQuestionAnswerSetter(setAnswers) {
  return useCallback((question, value) => {
    const key = getQuestionKey(question);
    setAnswers((prev) => ({ ...prev, [key]: value }));
  }, [setAnswers]);
}

function useChoiceToggle(answers, setQuestionAnswer) {
  return useCallback((question, optionId) => {
    const selectedIds = normalizeSelectedIds(answers[getQuestionKey(question)]);
    if (question.question_type === "poll") return setQuestionAnswer(question, [optionId]);
    if (selectedIds.includes(optionId)) {
      return setQuestionAnswer(question, selectedIds.filter((id) => id !== optionId));
    }
    if (selectedIds.length >= getSelectionLimit(question)) return;
    setQuestionAnswer(question, [...selectedIds, optionId]);
  }, [answers, setQuestionAnswer]);
}

function useCodeDragInitializer(currentQuestion, answers, setQuestionAnswer) {
  useEffect(() => {
    if (!currentQuestion || currentQuestion.question_type !== "code_drag_drop") return;
    const key = getQuestionKey(currentQuestion);
    if (Array.isArray(answers[key])) return;
    setQuestionAnswer(currentQuestion, [...(currentQuestion.code_blocks || [])]);
  }, [answers, currentQuestion, setQuestionAnswer]);
}

function reorderBlocks(source, fromIndex, toIndex) {
  if (fromIndex === null || toIndex === null || fromIndex === toIndex) return source;
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= source.length || toIndex >= source.length) {
    return source;
  }

  const next = [...source];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

function useCodeBlockMover(answers, dragIndex, setQuestionAnswer, setDragIndex) {
  return useCallback((question, toIndex) => {
    const key = getQuestionKey(question);
    const source = Array.isArray(answers[key]) ? [...answers[key]] : [...(question.code_blocks || [])];
    const next = reorderBlocks(source, dragIndex, toIndex);
    if (next === source) return;
    setQuestionAnswer(question, next);
    setDragIndex(null);
  }, [answers, dragIndex, setDragIndex, setQuestionAnswer]);
}

function useCodeBlockMoveByOffset(answers, setQuestionAnswer) {
  return useCallback((question, fromIndex, direction) => {
    const key = getQuestionKey(question);
    const toIndex = fromIndex + direction;
    const source = Array.isArray(answers[key]) ? [...answers[key]] : [...(question.code_blocks || [])];
    const next = reorderBlocks(source, fromIndex, toIndex);
    if (next === source) return;
    setQuestionAnswer(question, next);
  }, [answers, setQuestionAnswer]);
}

function useAttemptDerived(quiz, currentIndex, answers) {
  const questions = quiz?.questions || [];
  const currentQuestion = questions[currentIndex] || null;
  const answeredCount = useMemo(() => countAnsweredQuestions(questions, answers), [answers, questions]);

  return { questions, currentQuestion, answeredCount };
}

function useSubmitAttemptAction(primary, review, questions) {
  return useCallback(async () => {
    if (!primary.quiz || primary.submitting) return;
    primary.setSubmitting(true);
    primary.setError("");

    try {
      const payload = buildAttemptPayload(questions, primary.answers);
      const response = await submitPublicQuizAttempt(primary.quiz.id, payload);
      primary.setResult(response);
      resetReviewAndAttempts(review);
    } catch (error) {
      const message = error?.response?.data?.detail || error?.message || "Failed to submit quiz.";
      primary.setError(message);
    } finally {
      primary.setSubmitting(false);
    }
  }, [primary, questions, review]);
}

function useRestartAttemptAction(quizId, attemptId, navigate, primary, review) {
  return useCallback(() => {
    if (attemptId) {
      navigate(`/quiz/${quizId}`, { replace: true });
      return;
    }
    primary.setAnswers({});
    primary.setCurrentIndex(0);
    primary.setResult(null);
    primary.setError("");
    resetReviewAndAttempts(review);
  }, [attemptId, navigate, primary, quizId, review]);
}

function useToggleAttemptsAction(primary, review) {
  return useCallback(async () => {
    if (review.showAttempts) return review.setShowAttempts(false);
    if (!primary.quiz) return;
    review.setShowAttempts(true);
    if (review.attemptHistory !== null) return;

    review.setAttemptsLoading(true);
    review.setAttemptsError("");
    try {
      const response = await getPublicQuizAttemptHistory(primary.quiz.id);
      review.setAttemptHistory(Array.isArray(response.attempts) ? response.attempts : []);
    } catch (error) {
      const message = error?.response?.data?.detail || error?.message || "Failed to load attempts.";
      review.setAttemptsError(message);
      review.setAttemptHistory([]);
    } finally {
      review.setAttemptsLoading(false);
    }
  }, [primary.quiz, review]);
}

function buildHookResult(primary, review, derived, actions, questionActions) {
  return { ...primary, ...review, ...derived, ...actions, ...questionActions };
}

function useLoadAttemptState(quizId, attemptId, primary, review) {
  useAttemptLoader(quizId, attemptId, primary.setLoading, primary.setError, primary.setQuiz, primary.setResult, primary.setCurrentIndex, review.setReviewMode, review.setReviewIndex, review.setShowAttempts, review.setAttemptHistory, review.setAttemptsError);
}

function useAutoSaveProgress(primary, derived) {
  const timerRef = useRef(null);
  const latestQuizIdRef = useRef(null);
  const latestPayloadRef = useRef(null);

  useEffect(() => {
    if (!primary.quiz || primary.result) return;

    const hasAnyAnswer = Object.keys(primary.answers || {}).length > 0;
    if (!hasAnyAnswer) return;

    const payload = {
      answers: buildAttemptPayload(derived.questions, primary.answers),
    };
    latestQuizIdRef.current = primary.quiz.id;
    latestPayloadRef.current = payload;

    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(async () => {
      try {
        await savePublicQuizAttemptProgress(primary.quiz.id, payload);
      } catch (e) {
      }
    }, 500);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [primary.quiz, primary.answers, primary.result, derived.questions]);

  useEffect(() => {
    return () => {
      const quizId = latestQuizIdRef.current;
      const payload = latestPayloadRef.current;

      if (!quizId || !payload) return;

      savePublicQuizAttemptProgress(quizId, payload).catch(() => { });
    };
  }, []);
}

export function useNonLiveQuizAttempt({ quizId, attemptId, navigate }) {
  const primary = usePrimaryAttemptState();
  const review = useReviewAttemptState();
  useLoadAttemptState(quizId, attemptId, primary, review);

  const derived = useAttemptDerived(primary.quiz, primary.currentIndex, primary.answers);
  const setQuestionAnswer = useQuestionAnswerSetter(primary.setAnswers);
  const toggleChoiceAnswer = useChoiceToggle(primary.answers, setQuestionAnswer);

  useCodeDragInitializer(derived.currentQuestion, primary.answers, setQuestionAnswer);

  const moveCodeBlock = useCodeBlockMover(primary.answers, review.dragIndex, setQuestionAnswer, review.setDragIndex);
  const moveCodeBlockByOffset = useCodeBlockMoveByOffset(primary.answers, setQuestionAnswer);
  const submitAttempt = useSubmitAttemptAction(primary, review, derived.questions);
  const restartQuiz = useRestartAttemptAction(quizId, attemptId, navigate, primary, review);
  const toggleAttempts = useToggleAttemptsAction(primary, review);
  useAutoSaveProgress(primary, derived);

  return buildHookResult(
    primary,
    review,
    derived,
    { submitAttempt, restartQuiz, toggleAttempts },
    { setQuestionAnswer, toggleChoiceAnswer, moveCodeBlock, moveCodeBlockByOffset }
  );
}
