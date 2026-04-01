import { fireEvent, render, screen } from "@testing-library/react";
import QuestionRenderer from "../QuestionRenderer";

function createCallbacks() {
  return {
    onToggleChoice: jest.fn(),
    onTypeAnswerChange: jest.fn(),
    onDragStart: jest.fn(),
    onDropCodeBlock: jest.fn(),
    onMoveCodeBlock: jest.fn(),
  };
}

function renderQuestionRenderer(question, extraProps = {}) {
  const callbacks = createCallbacks();
  const props = {
    question,
    selectedAnswer: "",
    selectedOptionIds: [],
    selectionLimit: 1,
    ...callbacks,
    ...extraProps,
  };
  return { ...callbacks, ...render(<QuestionRenderer {...props} />) };
}

test("renders choice options and forwards selection callback", () => {
  const question = {
    question_type: "multiple_choice",
    question_id: 1,
    question_text: "Pick one",
    points: 100,
    answers: [
      { id: 11, answer_text: "Alpha" },
      { id: 12, answer_text: "Beta" },
    ],
  };
  const { onToggleChoice } = renderQuestionRenderer(question, {
    selectedOptionIds: [11],
    selectionLimit: 2,
  });

  expect(screen.getByText("Selected 1/2")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Beta" }));
  expect(onToggleChoice).toHaveBeenCalledWith(question, 12);
});

test("renders type answer textarea and forwards text change", () => {
  const question = {
    question_type: "type_answer",
    question_id: 2,
    question_text: "Explain recursion",
    points: 50,
    max_length: 150,
  };
  const { onTypeAnswerChange } = renderQuestionRenderer(question);

  fireEvent.change(screen.getByPlaceholderText("Type your answer"), { target: { value: "Base case first." } });
  expect(onTypeAnswerChange).toHaveBeenCalledWith(question, "Base case first.");
});

test("renders code analysis snippet metadata and choices", () => {
  const question = {
    question_type: "code_analysis",
    question_id: 3,
    question_text: "What does this output?",
    points: 100,
    language: "python",
    analysis_type: "output",
    code_snippet: "print(1 + 1)",
    answers: [{ id: 21, answer_text: "2" }],
  };
  renderQuestionRenderer(question);

  expect(screen.getByText("python")).toBeInTheDocument();
  expect(screen.getByText("output")).toBeInTheDocument();
  expect(screen.getByText("print(1 + 1)")).toBeInTheDocument();
});

test("renders drag blocks and wires drag callbacks", () => {
  const question = {
    question_type: "code_drag_drop",
    question_id: 4,
    question_text: "Order the lines",
    points: 100,
    code_blocks: ["line 1", "line 2"],
  };
  const { onDragStart, onDropCodeBlock, container } = renderQuestionRenderer(question);
  const blocks = container.querySelectorAll(".non-live-code-block");

  fireEvent.dragStart(blocks[0]);
  fireEvent.drop(blocks[1]);

  expect(onDragStart).toHaveBeenCalledWith(0);
  expect(onDropCodeBlock).toHaveBeenCalledWith(question, 1);
});

test("renders move controls and calls move callback", () => {
  const question = {
    question_type: "code_drag_drop",
    question_id: 5,
    question_text: "Order function",
    points: 100,
    code_blocks: ["a", "b", "c"],
  };
  const { onMoveCodeBlock } = renderQuestionRenderer(question);

  fireEvent.click(screen.getByRole("button", { name: "Move block 2 up" }));
  fireEvent.click(screen.getByRole("button", { name: "Move block 2 down" }));

  expect(onMoveCodeBlock).toHaveBeenCalledWith(question, 1, -1);
  expect(onMoveCodeBlock).toHaveBeenCalledWith(question, 1, 1);
});

test("renders nothing when question is null", () => {
  const { container } = renderQuestionRenderer(null);
  expect(container.firstChild).toBeNull();
});