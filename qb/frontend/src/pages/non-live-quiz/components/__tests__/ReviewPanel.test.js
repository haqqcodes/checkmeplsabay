import { render, screen, fireEvent } from "@testing-library/react";
import ReviewPanel from "../ReviewPanel";

function renderReviewPanel(extraProps = {}) {
  const callbacks = {
    onPrevious: jest.fn(),
    onNext: jest.fn(),
    onBack: jest.fn(),
  };
  const props = {
    reviewItem: {
      question_type: "multiple_choice",
      question_text: "Capital of France?",
      submitted_answer: ["Paris"],
      correct_answer: ["Paris"],
      correct: true,
    },
    reviewIndex: 0,
    totalItems: 2,
    ...callbacks,
    ...extraProps,
  };
  return { ...callbacks, ...render(<ReviewPanel {...props} />) };
}

test("renders review content and next navigation on non-final item", () => {
  const { onNext } = renderReviewPanel();

  expect(screen.getByText("Answer Review")).toBeInTheDocument();
  expect(screen.getByText("Question 1/2")).toBeInTheDocument();
  expect(screen.getByText("Correct")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(onNext).toHaveBeenCalledTimes(1);
});

test("renders back action on final review item", () => {
  const { onBack, onPrevious } = renderReviewPanel({ reviewIndex: 1, totalItems: 2 });

  fireEvent.click(screen.getByRole("button", { name: "Previous" }));
  fireEvent.click(screen.getByRole("button", { name: "Back to Results" }));

  expect(onPrevious).toHaveBeenCalledTimes(1);
  expect(onBack).toHaveBeenCalledTimes(1);
});

test("shows poll-specific correct answer message", () => {
  renderReviewPanel({
    reviewItem: {
      question_type: "poll",
      question_text: "Favorite language?",
      submitted_answer: ["Python"],
      correct_answer: null,
      correct: true,
    },
  });

  expect(screen.getByText("No single correct answer for poll questions.")).toBeInTheDocument();
});