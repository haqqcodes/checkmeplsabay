import { fireEvent, render, screen } from "@testing-library/react";
import QuestionEditor from "./QuestionEditor";

jest.mock("./editors/MCQEditor", () => () => <div data-testid="editor-mcq" />);
jest.mock("./editors/PollEditor", () => () => <div data-testid="editor-poll" />);
jest.mock("./editors/TypeAnswerEditor", () => () => <div data-testid="editor-type-answer" />);
jest.mock("./editors/CodeAnalysisEditor", () => () => <div data-testid="editor-code-analysis" />);
jest.mock("./editors/CodeDragDropEditor", () => () => <div data-testid="editor-code-drag-drop" />);

function renderQuestionEditor(question, index = 1, total = 3) {
  const onUpdate = jest.fn();
  const onMove = jest.fn();
  const onRemove = jest.fn();

  render(
    <QuestionEditor
      question={question}
      index={index}
      total={total}
      onUpdate={onUpdate}
      onMove={onMove}
      onRemove={onRemove}
    />
  );
  return { onUpdate, onMove, onRemove };
}

function updateBaseFields() {
  fireEvent.change(screen.getByLabelText("Question text"), { target: { value: "Updated question" } });
  fireEvent.change(screen.getByLabelText("Points"), { target: { value: "0" } });
  fireEvent.change(screen.getByLabelText("Difficulty"), { target: { value: "easy" } });
}

test("wires header actions and base field updates", () => {
  const question = {
    question_type: "multiple_choice",
    question_text: "Old text",
    points: 50,
    difficulty: "hard",
    answers: [],
  };
  const { onUpdate, onMove, onRemove } = renderQuestionEditor(question);

  fireEvent.click(screen.getByRole("button", { name: "↑ Up" }));
  fireEvent.click(screen.getByRole("button", { name: "↓ Down" }));
  fireEvent.click(screen.getByRole("button", { name: "Remove" }));
  updateBaseFields();

  expect(onMove).toHaveBeenCalledWith(1, -1);
  expect(onMove).toHaveBeenCalledWith(1, 1);
  expect(onRemove).toHaveBeenCalledWith(1);
  expect(onUpdate).toHaveBeenCalledWith(1, { question_text: "Updated question" });
  expect(onUpdate).toHaveBeenCalledWith(1, { points: 0 });
  expect(onUpdate).toHaveBeenCalledWith(1, { difficulty: "easy" });
  expect(screen.getByTestId("editor-mcq")).toBeInTheDocument();
});

test("hides points field for poll questions and renders poll editor", () => {
  const question = {
    question_type: "poll",
    question_text: "Pick one",
    points: 0,
    difficulty: "medium",
    answers: [],
  };
  renderQuestionEditor(question, 0, 2);

  expect(screen.queryByLabelText("Points")).not.toBeInTheDocument();
  expect(screen.getByTestId("editor-poll")).toBeInTheDocument();
});

test("renders type-specific editors by question type", () => {
  const variants = [
    { type: "type_answer", testId: "editor-type-answer" },
    { type: "code_analysis", testId: "editor-code-analysis" },
    { type: "code_drag_drop", testId: "editor-code-drag-drop" },
  ];

  variants.forEach((variant) => {
    const { unmount } = render(
      <QuestionEditor
        question={{ question_type: variant.type, question_text: "Q", points: 10, difficulty: "medium" }}
        index={0}
        total={1}
        onUpdate={jest.fn()}
        onMove={jest.fn()}
        onRemove={jest.fn()}
      />
    );
    expect(screen.getByTestId(variant.testId)).toBeInTheDocument();
    unmount();
  });
});