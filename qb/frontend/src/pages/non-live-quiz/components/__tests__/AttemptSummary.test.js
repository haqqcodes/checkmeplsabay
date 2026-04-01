import { render, screen, fireEvent } from "@testing-library/react";
import AttemptSummary from "../AttemptSummary";

function createActionHandlers() {
  return {
    onReview: jest.fn(),
    onToggleAttempts: jest.fn(),
    onRetry: jest.fn(),
    onBackToDashboard: jest.fn(),
  };
}

function renderAttemptSummary(extraProps = {}) {
  const handlers = createActionHandlers();
  const props = {
    result: { score: 80, earned_points: 8, max_points: 10, correct_answers: 4 },
    totalQuestions: 5,
    showAttempts: false,
    attemptsLoading: false,
    attemptsError: "",
    attemptHistory: null,
    ...handlers,
    ...extraProps,
  };
  return { ...handlers, ...render(<AttemptSummary {...props} />) };
}

test("renders score summary and wires action buttons", () => {
  const handlers = renderAttemptSummary();

  expect(screen.getByText("80%")).toBeInTheDocument();
  expect(screen.getByText("8/10")).toBeInTheDocument();
  expect(screen.getByText("4/5")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Review Answers" }));
  fireEvent.click(screen.getByRole("button", { name: "Show Attempts" }));
  fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
  fireEvent.click(screen.getByRole("button", { name: "Back to Dashboard" }));

  expect(handlers.onReview).toHaveBeenCalledTimes(1);
  expect(handlers.onToggleAttempts).toHaveBeenCalledTimes(1);
  expect(handlers.onRetry).toHaveBeenCalledTimes(1);
  expect(handlers.onBackToDashboard).toHaveBeenCalledTimes(1);
});

test("shows loading and error states for attempt history", () => {
  renderAttemptSummary({ showAttempts: true, attemptsLoading: true, attemptsError: "History failed." });
  expect(screen.getByText("All Attempts")).toBeInTheDocument();
  expect(screen.getByText("Loading attempts...")).toBeInTheDocument();
  expect(screen.getByText("History failed.")).toBeInTheDocument();
});

test("shows empty history message when no attempts exist", () => {
  renderAttemptSummary({ showAttempts: true, attemptHistory: [] });
  expect(screen.getByText("No attempts found for this quiz.")).toBeInTheDocument();
});

test("renders attempt history entries when available", () => {
  renderAttemptSummary({
    showAttempts: true,
    attemptHistory: [{ attempt_id: 9, score: 70, earned_points: 7, max_points: 10, completed_at: "2026-03-28T12:00:00Z" }],
  });

  expect(screen.getByText("70%")).toBeInTheDocument();
  expect(screen.getByText("7/10")).toBeInTheDocument();
});