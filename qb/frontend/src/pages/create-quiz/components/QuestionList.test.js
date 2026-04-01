import { render, screen, fireEvent } from "@testing-library/react";
import QuestionList from "./QuestionList";
import QuestionEditor from "./QuestionEditor";

jest.mock("./QuestionEditor", () => jest.fn((props) => <div data-testid={`question-editor-${props.index}`} />));

function renderQuestionList() {
  const onAddQuestion = jest.fn();
  const onUpdateQuestion = jest.fn();
  const onRemoveQuestion = jest.fn();
  const questions = [{ question_type: "multiple_choice" }, { question_type: "poll" }];

  render(
    <QuestionList
      questions={questions}
      onAddQuestion={onAddQuestion}
      onUpdateQuestion={onUpdateQuestion}
      onRemoveQuestion={onRemoveQuestion}
    />
  );
  return { questions, onAddQuestion, onUpdateQuestion, onRemoveQuestion };
}

test("shows question count and add actions", () => {
  const { onAddQuestion } = renderQuestionList();

  expect(screen.getByText("Questions (2)")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "+ Multiple Choice" }));
  fireEvent.click(screen.getByRole("button", { name: "+ Code Question" }));

  expect(onAddQuestion).toHaveBeenCalledWith("multiple_choice");
  expect(onAddQuestion).toHaveBeenCalledWith("code_analysis");
});

test("passes each question to QuestionEditor with callbacks", () => {
  const { questions, onUpdateQuestion, onRemoveQuestion } = renderQuestionList();

  expect(QuestionEditor).toHaveBeenCalledTimes(2);
  expect(QuestionEditor).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({
      question: questions[0],
      index: 0,
      total: 2,
      onUpdate: onUpdateQuestion,
      onRemove: onRemoveQuestion,
    }),
    expect.anything()
  );
});